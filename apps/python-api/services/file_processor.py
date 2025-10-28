"""
ファイル処理サービス
Quantum Espressoファイルの解析、検証、メタデータ抽出
"""

import os
import re
import hashlib
from typing import Dict, Any, List, Optional, Union
import asyncio
import logging
from pathlib import Path

# Scientific computing libraries
try:
    from ase.io import read as ase_read
    from ase import Atoms
    ASE_AVAILABLE = True
except ImportError:
    ASE_AVAILABLE = False
    logging.warning("ASE not available - some functionality will be limited")

try:
    from pymatgen.core import Structure
    from pymatgen.io.vasp import Poscar
    from pymatgen.io.cif import CifParser
    PYMATGEN_AVAILABLE = True
except ImportError:
    PYMATGEN_AVAILABLE = False
    logging.warning("pymatgen not available - some functionality will be limited")

logger = logging.getLogger(__name__)


class QEFileProcessor:
    """Quantum Espressoファイル処理クラス"""
    
    def __init__(self):
        self.supported_formats = {
            'input': ['.in', '.inp'],
            'output': ['.out'],
            'structure': ['.cif', '.xyz', '.xsf', '.dat']
        }
        
        # QE入力ファイルのセクション
        self.qe_sections = [
            '&CONTROL', '&SYSTEM', '&ELECTRONS', '&IONS', '&CELL',
            'ATOMIC_SPECIES', 'ATOMIC_POSITIONS', 'K_POINTS', 'CELL_PARAMETERS'
        ]
    
    async def extract_metadata(self, content: bytes, filename: str) -> Dict[str, Any]:
        """
        ファイルからメタデータを抽出
        
        Args:
            content: ファイル内容
            filename: ファイル名
            
        Returns:
            Dict[str, Any]: 抽出されたメタデータ
        """
        try:
            # ファイルの基本情報
            metadata = {
                'filename': filename,
                'size': len(content),
                'hash': hashlib.md5(content).hexdigest(),
                'format': self._detect_format(filename, content)
            }
            
            # テキストファイルとしてデコード
            try:
                text_content = content.decode('utf-8')
            except UnicodeDecodeError:
                try:
                    text_content = content.decode('latin1')
                except UnicodeDecodeError:
                    text_content = content.decode('utf-8', errors='ignore')
            
            # フォーマット別のメタデータ抽出
            file_ext = Path(filename).suffix.lower()
            
            if file_ext in ['.in', '.inp']:
                metadata.update(await self._extract_qe_input_metadata(text_content))
            elif file_ext == '.out':
                metadata.update(await self._extract_qe_output_metadata(text_content))
            elif file_ext in ['.xyz', '.cif', '.xsf']:
                metadata.update(await self._extract_structure_metadata(text_content, file_ext))
            
            return metadata
            
        except Exception as e:
            logger.error(f"Metadata extraction failed for {filename}: {e}")
            return {
                'filename': filename,
                'size': len(content),
                'error': str(e)
            }
    
    def _detect_format(self, filename: str, content: bytes) -> str:
        """ファイル形式を検出"""
        file_ext = Path(filename).suffix.lower()
        
        # 拡張子による判定
        for format_type, extensions in self.supported_formats.items():
            if file_ext in extensions:
                return format_type
        
        # 内容による判定
        try:
            text_content = content.decode('utf-8', errors='ignore')
            
            # QE入力ファイルの特徴
            if any(section in text_content for section in self.qe_sections):
                return 'qe_input'
            
            # QE出力ファイルの特徴
            if 'Program PWSCF' in text_content or 'Quantum ESPRESSO' in text_content:
                return 'qe_output'
                
        except:
            pass
        
        return 'unknown'
    
    async def _extract_qe_input_metadata(self, content: str) -> Dict[str, Any]:
        """QE入力ファイルのメタデータを抽出"""
        metadata = {'file_type': 'qe_input'}
        
        try:
            # 計算タイプの判定
            if 'calculation' in content:
                calc_match = re.search(r"calculation\s*=\s*['\"]([^'\"]+)['\"]", content, re.IGNORECASE)
                if calc_match:
                    metadata['calculation_type'] = calc_match.group(1)
            
            # システム情報
            if 'nat' in content:
                nat_match = re.search(r"nat\s*=\s*(\d+)", content, re.IGNORECASE)
                if nat_match:
                    metadata['num_atoms'] = int(nat_match.group(1))
            
            if 'ntyp' in content:
                ntyp_match = re.search(r"ntyp\s*=\s*(\d+)", content, re.IGNORECASE)
                if ntyp_match:
                    metadata['num_atom_types'] = int(ntyp_match.group(1))
            
            # 原子種の抽出
            atomic_species_section = re.search(
                r"ATOMIC_SPECIES\s*\n(.*?)(?=\n[A-Z_]+|\nK_POINTS|\nATOMIC_POSITIONS|\nCELL_PARAMETERS|$)",
                content, re.DOTALL | re.IGNORECASE
            )
            
            if atomic_species_section:
                species_lines = atomic_species_section.group(1).strip().split('\n')
                species = []
                for line in species_lines:
                    if line.strip():
                        parts = line.strip().split()
                        if len(parts) >= 3:
                            species.append({
                                'symbol': parts[0],
                                'mass': float(parts[1]),
                                'pseudopotential': parts[2]
                            })
                metadata['atomic_species'] = species
            
            # K点情報
            if 'K_POINTS' in content:
                k_points_match = re.search(r"K_POINTS\s*\{?\s*([^}]*)\}?", content, re.IGNORECASE)
                if k_points_match:
                    metadata['k_points_type'] = k_points_match.group(1).strip()
            
        except Exception as e:
            logger.error(f"QE input metadata extraction failed: {e}")
            metadata['extraction_error'] = str(e)
        
        return metadata
    
    async def _extract_qe_output_metadata(self, content: str) -> Dict[str, Any]:
        """QE出力ファイルのメタデータを抽出"""
        metadata = {'file_type': 'qe_output'}
        
        try:
            # プログラム情報
            if 'Program PWSCF' in content:
                version_match = re.search(r"Program PWSCF v\.(\S+)", content)
                if version_match:
                    metadata['pwscf_version'] = version_match.group(1)
            
            # 計算完了の確認
            if 'JOB DONE' in content:
                metadata['calculation_completed'] = True
            else:
                metadata['calculation_completed'] = False
            
            # エネルギー情報
            energy_matches = re.findall(r"!\s*total energy\s*=\s*([-\d.]+)\s*Ry", content)
            if energy_matches:
                metadata['final_energy'] = float(energy_matches[-1])
                metadata['energy_unit'] = 'Ry'
            
            # 収束情報
            scf_cycles = len(re.findall(r"iteration #\s*\d+", content))
            metadata['scf_cycles'] = scf_cycles
            
            # エラーや警告の検出
            warnings = re.findall(r"Warning:.*", content)
            errors = re.findall(r"Error:.*|ERROR:.*", content)
            
            if warnings:
                metadata['warnings'] = warnings[:5]  # 最初の5つのみ
            
            if errors:
                metadata['errors'] = errors[:5]  # 最初の5つのみ
            
        except Exception as e:
            logger.error(f"QE output metadata extraction failed: {e}")
            metadata['extraction_error'] = str(e)
        
        return metadata
    
    async def _extract_structure_metadata(self, content: str, file_ext: str) -> Dict[str, Any]:
        """構造ファイルのメタデータを抽出"""
        metadata = {'file_type': 'structure'}
        
        try:
            if file_ext == '.xyz':
                lines = content.strip().split('\n')
                if len(lines) >= 2:
                    metadata['num_atoms'] = int(lines[0])
                    metadata['comment'] = lines[1] if len(lines) > 1 else ""
                    
                    # 原子の種類を抽出
                    atoms = []
                    for line in lines[2:2+metadata['num_atoms']]:
                        parts = line.strip().split()
                        if len(parts) >= 4:
                            atoms.append(parts[0])
                    
                    from collections import Counter
                    atom_counts = Counter(atoms)
                    metadata['composition'] = dict(atom_counts)
                    metadata['chemical_formula'] = ''.join([f"{atom}{count if count > 1 else ''}" 
                                                          for atom, count in atom_counts.items()])
            
            elif file_ext == '.cif' and PYMATGEN_AVAILABLE:
                # pymatgenを使用してCIFファイルを解析
                from io import StringIO
                parser = CifParser(StringIO(content))
                structure = parser.get_structures()[0]
                
                metadata.update({
                    'num_atoms': len(structure),
                    'chemical_formula': structure.composition.reduced_formula,
                    'lattice_parameters': {
                        'a': structure.lattice.a,
                        'b': structure.lattice.b,
                        'c': structure.lattice.c,
                        'alpha': structure.lattice.alpha,
                        'beta': structure.lattice.beta,
                        'gamma': structure.lattice.gamma,
                        'volume': structure.lattice.volume
                    },
                    'space_group': structure.get_space_group_info()[0]
                })
            
        except Exception as e:
            logger.error(f"Structure metadata extraction failed: {e}")
            metadata['extraction_error'] = str(e)
        
        return metadata
    
    async def validate_file(self, content: bytes, filename: str, file_type: str) -> Dict[str, Any]:
        """
        ファイルの検証
        
        Args:
            content: ファイル内容
            filename: ファイル名
            file_type: ファイルタイプ
            
        Returns:
            Dict[str, Any]: 検証結果
        """
        validation_result = {
            'is_valid': True,
            'format': self._detect_format(filename, content),
            'errors': [],
            'warnings': [],
            'suggestions': []
        }
        
        try:
            # テキストファイルとしてデコード
            try:
                text_content = content.decode('utf-8')
            except UnicodeDecodeError:
                validation_result['warnings'].append("File contains non-UTF-8 characters")
                text_content = content.decode('utf-8', errors='ignore')
            
            file_ext = Path(filename).suffix.lower()
            
            # ファイルタイプ別の検証
            if file_type == 'INPUT' and file_ext in ['.in', '.inp']:
                await self._validate_qe_input(text_content, validation_result)
            elif file_type == 'OUTPUT' and file_ext == '.out':
                await self._validate_qe_output(text_content, validation_result)
            elif file_type == 'STRUCTURE':
                await self._validate_structure_file(text_content, file_ext, validation_result)
            
            # エラーがある場合はis_validをFalseに
            if validation_result['errors']:
                validation_result['is_valid'] = False
                
        except Exception as e:
            validation_result['is_valid'] = False
            validation_result['errors'].append(f"Validation failed: {str(e)}")
        
        return validation_result
    
    async def _validate_qe_input(self, content: str, result: Dict[str, Any]):
        """QE入力ファイルの検証"""
        # 必須セクションの確認
        required_sections = ['&CONTROL', '&SYSTEM', '&ELECTRONS']
        missing_sections = []
        
        for section in required_sections:
            if section not in content:
                missing_sections.append(section)
        
        if missing_sections:
            result['errors'].extend([f"Missing required section: {section}" for section in missing_sections])
        
        # ATOMIC_SPECIESとATOMIC_POSITIONSの確認
        if 'ATOMIC_SPECIES' not in content:
            result['errors'].append("Missing ATOMIC_SPECIES section")
        
        if 'ATOMIC_POSITIONS' not in content:
            result['errors'].append("Missing ATOMIC_POSITIONS section")
        
        # 基本パラメータの確認
        if 'nat' not in content:
            result['warnings'].append("Number of atoms (nat) not specified")
        
        if 'ntyp' not in content:
            result['warnings'].append("Number of atom types (ntyp) not specified")
    
    async def _validate_qe_output(self, content: str, result: Dict[str, Any]):
        """QE出力ファイルの検証"""
        if 'Program PWSCF' not in content and 'Quantum ESPRESSO' not in content:
            result['errors'].append("Not a valid Quantum ESPRESSO output file")
        
        if 'JOB DONE' not in content:
            result['warnings'].append("Calculation may not have completed successfully")
        
        # エラーメッセージの確認
        error_patterns = [
            r"Error in routine.*",
            r"ERROR:.*",
            r"from.*: error #.*"
        ]
        
        for pattern in error_patterns:
            matches = re.findall(pattern, content, re.IGNORECASE)
            if matches:
                result['errors'].extend(matches[:3])  # 最初の3つのみ
    
    async def _validate_structure_file(self, content: str, file_ext: str, result: Dict[str, Any]):
        """構造ファイルの検証"""
        if file_ext == '.xyz':
            lines = content.strip().split('\n')
            if len(lines) < 2:
                result['errors'].append("XYZ file must have at least 2 lines (atom count and comment)")
                return
            
            try:
                num_atoms = int(lines[0])
                if len(lines) < 2 + num_atoms:
                    result['errors'].append(f"XYZ file claims {num_atoms} atoms but only has {len(lines) - 2} coordinate lines")
            except ValueError:
                result['errors'].append("First line of XYZ file must be an integer (number of atoms)")
        
        elif file_ext == '.cif':
            if '_cell_length_a' not in content:
                result['warnings'].append("CIF file may be missing lattice parameters")
            
            if '_atom_site' not in content:
                result['warnings'].append("CIF file may be missing atomic positions")