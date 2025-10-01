"""
Quantum Espresso計算サービス
QE計算の実行、監視、結果処理を担当

注意: 実際のQE計算は非常に複雑で、適切な計算環境が必要です。
この実装はデモ用のスタブであり、本番環境では適切なジョブキューシステム
（Celery、Redis Queue等）と計算クラスターの統合が必要です。
"""

import os
import asyncio
import tempfile
import subprocess
from typing import Dict, Any, List, Optional
import logging
from datetime import datetime
import json
from pathlib import Path

from services.supabase_client import get_supabase_client
from services.zpe_vibrations import ZPEComputationConfig, run_vibrations

logger = logging.getLogger(__name__)


class QECalculator:
    """Quantum Espresso計算実行クラス"""
    
    def __init__(self):
        self.running_calculations = {}  # 実行中の計算を追跡
        self.qe_executable = os.getenv('QE_EXECUTABLE', 'pw.x')  # QEの実行ファイルパス
        self.max_concurrent = int(os.getenv('MAX_CONCURRENT_CALCULATIONS', '2'))
    
    async def start_calculation_async(
        self,
        calculation_id: str,
        input_file_record: Dict[str, Any],
        parameters: Optional[Dict[str, Any]] = None,
        calculation_type: Optional[str] = None,
    ):
        """
        計算を非同期で開始
        
        Args:
            calculation_id: 計算ID
            input_file_record: 入力ファイルのレコード
            parameters: 追加パラメータ
        """
        try:
            # 同時実行制限チェック
            if len(self.running_calculations) >= self.max_concurrent:
                await self._update_calculation_status(
                    calculation_id, 
                    "FAILED", 
                    error_message="Maximum concurrent calculations reached"
                )
                return
            
            # 実行中リストに追加
            self.running_calculations[calculation_id] = {
                'start_time': datetime.now(),
                'status': 'RUNNING'
            }
            
            # 計算ステータスを更新
            await self._update_calculation_status(
                calculation_id, 
                "RUNNING",
                start_time=datetime.now()
            )
            
            # バックグラウンドタスクとして実行
            asyncio.create_task(
                self._execute_calculation(
                    calculation_id,
                    input_file_record,
                    parameters,
                    calculation_type=calculation_type,
                )
            )
            
        except Exception as e:
            logger.error(f"Failed to start calculation {calculation_id}: {e}")
            await self._update_calculation_status(
                calculation_id, 
                "FAILED", 
                error_message=str(e)
            )
    
    async def _execute_calculation(
        self,
        calculation_id: str,
        input_file_record: Dict[str, Any],
        parameters: Optional[Dict[str, Any]] = None,
        *,
        calculation_type: Optional[str] = None,
    ):
        """
        実際の計算実行（スタブ実装）
        
        本番環境では、ここで以下の処理を行います:
        1. 入力ファイルのダウンロード
        2. QE計算の実行
        3. 出力ファイルの処理
        4. 結果の保存
        """
        try:
            logger.info(f"Starting calculation {calculation_id}")
            
            # 入力ファイルをダウンロード
            supabase = get_supabase_client()
            
            storage_response = supabase.storage.from_("qe-files").download(
                input_file_record["file_path"]
            )
            
            if storage_response.error:
                raise Exception(f"Failed to download input file: {storage_response.error.message}")
            
            input_content = storage_response.data
            
            job_type = calculation_type or (parameters or {}).get("calculation_type")
            job_type = (job_type or "SCF").upper()

            if job_type == "ZPE":
                await self._run_zpe_calculation(
                    calculation_id,
                    input_file_record,
                    input_content,
                    parameters or {},
                )
            else:
                await self._simulate_standard_calculation(
                    calculation_id,
                    input_file_record,
                    input_content,
                    job_type,
                    parameters or {},
                )
            
        except Exception as e:
            logger.error(f"Calculation {calculation_id} failed: {e}")
            await self._update_calculation_status(
                calculation_id,
                "FAILED",
                end_time=datetime.now(),
                error_message=str(e)
            )
        
        finally:
            # 実行中リストから削除
            if calculation_id in self.running_calculations:
                del self.running_calculations[calculation_id]

    async def _simulate_standard_calculation(
        self,
        calculation_id: str,
        input_file_record: Dict[str, Any],
        input_content: bytes,
        calculation_type: str,
        parameters: Dict[str, Any],
    ) -> None:
        # デモ用の遅延（実際の計算時間をシミュレート）
        if calculation_type == "SCF":
            await asyncio.sleep(10)
        elif calculation_type == "BANDS":
            await asyncio.sleep(30)
        else:
            await asyncio.sleep(15)

        demo_results = await self._generate_demo_results(
            calculation_type.lower(), input_file_record["filename"]
        )

        output_file_id = await self._create_output_file(
            calculation_id,
            input_file_record,
            demo_results,
        )

        await self._update_calculation_status(
            calculation_id,
            "COMPLETED",
            end_time=datetime.now(),
            output_file_id=output_file_id,
            results=demo_results,
        )

        logger.info(f"Calculation {calculation_id} completed successfully")

    async def _run_zpe_calculation(
        self,
        calculation_id: str,
        input_file_record: Dict[str, Any],
        input_content: bytes,
        parameters: Dict[str, Any],
    ) -> None:
        supabase = get_supabase_client()

        mobile_indices = parameters.get("mobile_indices", [])
        if not isinstance(mobile_indices, list) or not mobile_indices:
            raise ValueError("ZPE calculation requires non-empty mobile_indices list")

        config = ZPEComputationConfig(
            vib_name=parameters.get("vib_name", "vib_ads"),
            delta=float(parameters.get("delta", 0.01)),
            kpts_default=tuple(parameters.get("kpts", (3, 3, 1))),
            low_cut_cm=float(parameters.get("low_cut_cm", 50.0)),
            outdir=parameters.get("outdir", "calc_scratch"),
            pseudo_map=parameters.get("pseudopotentials"),
            use_mpi=bool(parameters.get("use_mpi", True)),
            np_core=int(parameters.get("np_core", 12)),
        )

        use_environ = bool(parameters.get("use_environ", False))
        new_calc = bool(parameters.get("new_calc", False))
        environ_storage_path = parameters.get("environ_storage_path")
        environ_inline = parameters.get("environ_content")

        def _run_job():
            import os

            with tempfile.TemporaryDirectory() as tmpdir:
                working_dir = Path(tmpdir)
                filename = parameters.get("input_filename") or input_file_record["filename"]
                qe_path = working_dir / filename
                qe_path.write_bytes(input_content)

                if use_environ and environ_inline:
                    (working_dir / "environ.in").write_text(
                        environ_inline,
                        encoding="utf-8",
                    )

                if use_environ and environ_storage_path:
                    storage = supabase.storage.from_("qe-files").download(environ_storage_path)
                    if storage.error:
                        raise RuntimeError(
                            f"Failed to download environ.in from storage: {storage.error.message}"
                        )
                    (working_dir / "environ.in").write_bytes(storage.data)

                original_cwd = Path.cwd()
                try:
                    os.chdir(working_dir)
                    result = run_vibrations(
                        qe_path,
                        mobile_indices,
                        config=config,
                        use_environ=use_environ,
                        new_calc=new_calc,
                    )
                    artifacts = [
                        {
                            "name": result.summary_path.name,
                            "data": result.summary_path.read_bytes(),
                            "content_type": "text/plain",
                        },
                        {
                            "name": result.csv_path.name,
                            "data": result.csv_path.read_bytes(),
                            "content_type": "text/csv",
                        },
                    ]
                finally:
                    os.chdir(original_cwd)

                return result, artifacts

        result, artifacts = await asyncio.to_thread(_run_job)

        artifact_infos = []
        for artifact in artifacts:
            storage_path = (
                f"{input_file_record['user_id']}/calculations/{calculation_id}/{artifact['name']}"
            )
            upload_response = supabase.storage.from_("qe-files").upload(
                storage_path,
                artifact["data"],
                file_options={"content-type": artifact["content_type"], "upsert": True},
            )
            if upload_response.error:
                raise RuntimeError(
                    f"Failed to upload artifact {artifact['name']}: {upload_response.error.message}"
                )
            artifact_infos.append({
                "name": artifact["name"],
                "path": storage_path,
                "content_type": artifact["content_type"],
            })

        results_payload = {
            "calculation_type": "ZPE",
            "zpe_ev": result.zpe_ev,
            "frequencies_cm": result.frequencies_cm,
            "mobile_indices": result.mobile_indices,
            "kpts": list(result.kpts),
            "cache_report": result.cache_report,
            "use_environ": result.use_environ,
            "mode": result.mode,
            "artifacts": artifact_infos,
        }

        await self._update_calculation_status(
            calculation_id,
            "COMPLETED",
            end_time=result.end_time,
            results=results_payload,
        )

        logger.info(f"ZPE calculation {calculation_id} completed successfully")

    async def _generate_demo_results(self, calculation_type: str, input_filename: str) -> Dict[str, Any]:
        """デモ用の計算結果を生成"""
        import random
        
        base_results = {
            'calculation_type': calculation_type,
            'input_file': input_filename,
            'convergence_achieved': True,
            'scf_cycles': random.randint(5, 15),
        }
        
        if calculation_type == 'scf':
            base_results.update({
                'total_energy': -123.456789 + random.uniform(-1, 1),
                'energy_unit': 'Ry',
                'forces': [[random.uniform(-0.1, 0.1) for _ in range(3)] for _ in range(4)],
                'stress': [[random.uniform(-0.01, 0.01) for _ in range(3)] for _ in range(3)],
            })
        
        elif calculation_type == 'bands':
            base_results.update({
                'band_gap': random.uniform(0.5, 3.0),
                'band_gap_unit': 'eV',
                'num_bands': random.randint(10, 20),
                'fermi_energy': random.uniform(-5, 5),
            })
        
        elif calculation_type == 'dos':
            base_results.update({
                'dos_at_fermi': random.uniform(0.1, 2.0),
                'fermi_energy': random.uniform(-5, 5),
                'energy_range': [-10, 10],
            })
        
        return base_results
    
    async def _create_output_file(
        self, 
        calculation_id: str, 
        input_file_record: Dict[str, Any], 
        results: Dict[str, Any]
    ) -> str:
        """出力ファイルを作成してアップロード"""
        try:
            supabase = get_supabase_client()
            
            # デモ用の出力内容を生成
            output_content = self._generate_demo_output(results)
            output_bytes = output_content.encode('utf-8')
            
            # ファイルパス生成
            user_id = input_file_record["user_id"]
            output_filename = f"output_{calculation_id}.out"
            output_path = f"{user_id}/output/{output_filename}"
            
            # Storageにアップロード
            upload_response = supabase.storage.from_("qe-files").upload(
                path=output_path,
                file=output_bytes,
                file_options={"content-type": "text/plain"}
            )
            
            if upload_response.error:
                raise Exception(f"Failed to upload output file: {upload_response.error.message}")
            
            # データベースに記録
            import hashlib
            content_hash = hashlib.sha256(output_bytes).hexdigest()
            
            db_response = supabase.table("qe_files").insert({
                "user_id": user_id,
                "filename": output_filename,
                "file_type": "OUTPUT",
                "file_path": output_path,
                "content_hash": content_hash,
                "metadata": {"generated_by_calculation": calculation_id},
                "file_size": len(output_bytes)
            }).execute()
            
            if db_response.error:
                raise Exception(f"Failed to record output file: {db_response.error.message}")
            
            return db_response.data[0]["id"]
            
        except Exception as e:
            logger.error(f"Failed to create output file for calculation {calculation_id}: {e}")
            raise
    
    def _generate_demo_output(self, results: Dict[str, Any]) -> str:
        """デモ用のQE出力ファイルを生成"""
        output = f"""
     Program PWSCF v.7.0 starts on {datetime.now().strftime('%d%b%Y at %H:%M:%S')}

     This program is part of the open-source Quantum ESPRESSO suite
     for quantum simulation of materials; please cite
         "P. Giannozzi et al., J. Phys.:Condens. Matter 21 395502 (2009);
          URL http://www.quantum-espresso.org", 
     in publications or presentations arising from this work. More details at
     http://www.quantum-espresso.org/quote

     Serial version

     Current dimensions of program PWSCF are:
     Max number of different atomic species (ntypx) = 10
     Max number of k-points (npk) =  40000
     Max angular momentum in pseudopotentials (lmaxx) =  3

     Demo calculation results:
     Calculation type: {results.get('calculation_type', 'scf')}
     SCF cycles: {results.get('scf_cycles', 10)}
     
"""
        
        if 'total_energy' in results:
            output += f"""
     Final energy calculation:
     !    total energy              = {results['total_energy']:.8f} {results.get('energy_unit', 'Ry')}
     
"""
        
        if 'forces' in results:
            output += "\n     Forces acting on atoms (Ry/au):\n"
            for i, force in enumerate(results['forces'][:4]):  # 最初の4原子のみ
                output += f"     atom    {i+1} type  1   force =  {force[0]:8.5f} {force[1]:8.5f} {force[2]:8.5f}\n"
        
        output += f"""
     convergence has been achieved in {results.get('scf_cycles', 10)} iterations

     JOB DONE.

"""
        return output
    
    async def _update_calculation_status(
        self,
        calculation_id: str,
        status: str,
        start_time: Optional[datetime] = None,
        end_time: Optional[datetime] = None,
        output_file_id: Optional[str] = None,
        results: Optional[Dict[str, Any]] = None,
        error_message: Optional[str] = None
    ):
        """計算ステータスをデータベースで更新"""
        try:
            supabase = get_supabase_client()
            
            update_data = {"status": status}
            
            if start_time:
                update_data["start_time"] = start_time.isoformat()
            
            if end_time:
                update_data["end_time"] = end_time.isoformat()
            
            if output_file_id:
                update_data["output_file_id"] = output_file_id
            
            if results:
                update_data["results"] = results
            
            if error_message:
                update_data["error_message"] = error_message
            
            response = supabase.table("calculations").update(update_data).eq("id", calculation_id).execute()
            
            if response.error:
                logger.error(f"Failed to update calculation status: {response.error.message}")
            
        except Exception as e:
            logger.error(f"Failed to update calculation status for {calculation_id}: {e}")
    
    async def cancel_calculation(self, calculation_id: str):
        """計算をキャンセル（スタブ実装）"""
        if calculation_id in self.running_calculations:
            # 実際の実装では、実行中のプロセスを停止
            logger.info(f"Cancelling calculation {calculation_id}")
            del self.running_calculations[calculation_id]
        
        # 本番環境では、実行中のジョブを適切に終了させる処理が必要
    
    async def parse_output_file(self, output_file_id: str) -> Dict[str, Any]:
        """出力ファイルを解析（スタブ実装）"""
        try:
            supabase = get_supabase_client()
            
            # ファイル情報を取得
            response = supabase.table("qe_files").select("*").eq("id", output_file_id).execute()
            
            if response.error or not response.data:
                raise Exception("Output file not found")
            
            file_record = response.data[0]
            
            # ファイル内容をダウンロード
            storage_response = supabase.storage.from_("qe-files").download(file_record["file_path"])
            
            if storage_response.error:
                raise Exception(f"Failed to download output file: {storage_response.error.message}")
            
            content = storage_response.data.decode('utf-8')
            
            # 簡単な解析（実際の実装はより詳細になります）
            analysis = {
                'file_id': output_file_id,
                'job_completed': 'JOB DONE' in content,
                'program_version': self._extract_version(content),
                'calculation_summary': self._extract_summary(content)
            }
            
            return analysis
            
        except Exception as e:
            logger.error(f"Failed to parse output file {output_file_id}: {e}")
            return {'error': str(e)}
    
    def _extract_version(self, content: str) -> Optional[str]:
        """バージョン情報を抽出"""
        import re
        match = re.search(r"Program PWSCF v\.(\S+)", content)
        return match.group(1) if match else None
    
    def _extract_summary(self, content: str) -> Dict[str, Any]:
        """計算サマリーを抽出"""
        summary = {}
        
        # エネルギー抽出
        import re
        energy_match = re.search(r"!\s*total energy\s*=\s*([-\d.]+)\s*(\w+)", content)
        if energy_match:
            summary['total_energy'] = float(energy_match.group(1))
            summary['energy_unit'] = energy_match.group(2)
        
        # 収束サイクル数
        cycles_match = re.search(r"convergence has been achieved in\s*(\d+)\s*iterations", content)
        if cycles_match:
            summary['scf_cycles'] = int(cycles_match.group(1))
        
        return summary
