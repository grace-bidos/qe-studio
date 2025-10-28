"""
分子構造処理サービス
分子構造の解析、変換、可視化データ生成
"""

import os
import re
from typing import Dict, Any, List, Optional, Tuple
import logging
from pathlib import Path
import json
import math

# Scientific computing libraries
try:
    from ase.io import read as ase_read, write as ase_write
    from ase import Atoms
    from ase.visualize import view
    ASE_AVAILABLE = True
except ImportError:
    ASE_AVAILABLE = False
    logging.warning("ASE not available - some functionality will be limited")

try:
    from pymatgen.core import Structure, Molecule
    from pymatgen.io.vasp import Poscar
    from pymatgen.io.cif import CifParser, CifWriter
    from pymatgen.io.xyz import XYZ
    from pymatgen.analysis.structure_analyzer import SpacegroupAnalyzer
    PYMATGEN_AVAILABLE = True
except ImportError:
    PYMATGEN_AVAILABLE = False
    logging.warning("pymatgen not available - some functionality will be limited")

logger = logging.getLogger(__name__)


class StructureProcessor:
    """分子構造処理クラス"""
    
    def __init__(self):
        self.supported_input_formats = ['.xyz', '.cif', '.xsf', '.pdb', '.in', '.inp']
        self.supported_output_formats = ['xyz', 'cif', 'pdb', 'json', 'mol2']
        
        # 元素の原子量（簡易版）
        self.atomic_masses = {
            'H': 1.008, 'He': 4.003, 'Li': 6.941, 'Be': 9.012, 'B': 10.811,
            'C': 12.011, 'N': 14.007, 'O': 15.999, 'F': 18.998, 'Ne': 20.180,
            'Na': 22.990, 'Mg': 24.305, 'Al': 26.982, 'Si': 28.085, 'P': 30.974,
            'S': 32.066, 'Cl': 35.453, 'Ar': 39.948, 'K': 39.098, 'Ca': 40.078,
        }
        
        # 元素の色（可視化用）
        self.element_colors = {
            'H': '#FFFFFF', 'C': '#909090', 'N': '#3050F8', 'O': '#FF0D0D',
            'F': '#90E050', 'Na': '#AB5CF2', 'Mg': '#8AFF00', 'Al': '#BFA6A6',
            'Si': '#F0C8A0', 'P': '#FF8000', 'S': '#FFFF30', 'Cl': '#1FF01F',
        }
    
    async def analyze_structure(
        self, 
        content: bytes, 
        filename: str, 
        file_type: str
    ) -> Dict[str, Any]:
        """
        分子構造を解析
        
        Args:
            content: ファイル内容
            filename: ファイル名
            file_type: ファイルタイプ
            
        Returns:
            Dict[str, Any]: 構造解析結果
        """
        try:
            # テキストとしてデコード
            text_content = content.decode('utf-8', errors='ignore')
            file_ext = Path(filename).suffix.lower()
            
            if file_ext == '.xyz':
                return await self._analyze_xyz(text_content)
            elif file_ext == '.cif':
                return await self._analyze_cif(text_content)
            elif file_ext in ['.in', '.inp']:
                return await self._analyze_qe_input(text_content)
            else:
                # 一般的な解析
                return await self._analyze_generic(text_content, file_ext)
                
        except Exception as e:
            logger.error(f"Structure analysis failed for {filename}: {e}")
            return {
                'error': str(e),
                'formula': 'Unknown',
                'num_atoms': 0,
                'atoms': []
            }
    
    async def _analyze_xyz(self, content: str) -> Dict[str, Any]:
        """XYZファイルの解析"""
        lines = content.strip().split('\n')
        
        if len(lines) < 2:
            raise ValueError("Invalid XYZ file format")
        
        num_atoms = int(lines[0])
        comment = lines[1] if len(lines) > 1 else ""
        
        atoms = []
        elements = []
        
        for i in range(2, min(2 + num_atoms, len(lines))):
            parts = lines[i].strip().split()
            if len(parts) >= 4:
                element = parts[0]
                x, y, z = float(parts[1]), float(parts[2]), float(parts[3])
                
                atoms.append({
                    'element': element,
                    'position': [x, y, z],
                    'index': i - 2
                })
                elements.append(element)
        
        # 化学式の生成
        from collections import Counter
        element_counts = Counter(elements)
        formula = ''.join([f"{elem}{count if count > 1 else ''}" 
                          for elem, count in sorted(element_counts.items())])
        
        # 分子量計算
        molecular_weight = sum(
            self.atomic_masses.get(elem, 0) * count 
            for elem, count in element_counts.items()
        )
        
        # 重心計算
        if atoms:
            center_of_mass = [
                sum(atom['position'][i] for atom in atoms) / len(atoms)
                for i in range(3)
            ]
        else:
            center_of_mass = [0, 0, 0]
        
        return {
            'formula': formula,
            'num_atoms': num_atoms,
            'atoms': atoms,
            'comment': comment,
            'properties': {
                'molecular_weight': molecular_weight,
                'center_of_mass': center_of_mass,
                'element_counts': dict(element_counts)
            }
        }
    
    async def _analyze_cif(self, content: str) -> Dict[str, Any]:
        """CIFファイルの解析"""
        if not PYMATGEN_AVAILABLE:
            return await self._analyze_cif_simple(content)
        
        try:
            from io import StringIO
            parser = CifParser(StringIO(content))
            structure = parser.get_structures()[0]
            
            atoms = []
            for i, site in enumerate(structure):
                atoms.append({
                    'element': str(site.specie),
                    'position': site.coords.tolist(),
                    'index': i
                })
            
            # 空間群の取得
            try:
                spacegroup_analyzer = SpacegroupAnalyzer(structure)
                space_group = spacegroup_analyzer.get_space_group_symbol()
            except:
                space_group = "Unknown"
            
            return {
                'formula': structure.composition.reduced_formula,
                'num_atoms': len(structure),
                'atoms': atoms,
                'lattice_parameters': {
                    'a': structure.lattice.a,
                    'b': structure.lattice.b,
                    'c': structure.lattice.c,
                    'alpha': structure.lattice.alpha,
                    'beta': structure.lattice.beta,
                    'gamma': structure.lattice.gamma,
                    'volume': structure.lattice.volume
                },
                'properties': {
                    'space_group': space_group,
                    'crystal_system': structure.lattice.lattice_system,
                    'density': structure.density
                }
            }
            
        except Exception as e:
            logger.error(f"CIF analysis with pymatgen failed: {e}")
            return await self._analyze_cif_simple(content)
    
    async def _analyze_cif_simple(self, content: str) -> Dict[str, Any]:
        """CIFファイルの簡易解析"""
        lines = content.split('\n')
        
        # 格子パラメータの抽出
        lattice_params = {}
        for line in lines:
            if '_cell_length_a' in line:
                lattice_params['a'] = float(line.split()[1])
            elif '_cell_length_b' in line:
                lattice_params['b'] = float(line.split()[1])
            elif '_cell_length_c' in line:
                lattice_params['c'] = float(line.split()[1])
        
        # 原子位置の抽出（簡易版）
        atoms = []
        in_atom_section = False
        
        for line in lines:
            if '_atom_site_label' in line:
                in_atom_section = True
                continue
            elif in_atom_section and line.strip() and not line.startswith('_'):
                parts = line.strip().split()
                if len(parts) >= 4:
                    atoms.append({
                        'element': parts[1] if len(parts) > 1 else parts[0],
                        'position': [float(parts[2]), float(parts[3]), float(parts[4])],
                        'index': len(atoms)
                    })
        
        return {
            'formula': 'Unknown',
            'num_atoms': len(atoms),
            'atoms': atoms,
            'lattice_parameters': lattice_params
        }
    
    async def _analyze_qe_input(self, content: str) -> Dict[str, Any]:
        """QE入力ファイルから構造を抽出"""
        # ATOMIC_POSITIONSセクションを抽出
        atomic_positions_match = re.search(
            r"ATOMIC_POSITIONS\s*\{?\s*(\w*)\s*\}?\s*\n(.*?)(?=\n[A-Z_]+|\nK_POINTS|\nCELL_PARAMETERS|$)",
            content, re.DOTALL | re.IGNORECASE
        )
        
        atoms = []
        if atomic_positions_match:
            coordinate_type = atomic_positions_match.group(1) or 'alat'
            positions_text = atomic_positions_match.group(2)
            
            for i, line in enumerate(positions_text.strip().split('\n')):
                parts = line.strip().split()
                if len(parts) >= 4:
                    atoms.append({
                        'element': parts[0],
                        'position': [float(parts[1]), float(parts[2]), float(parts[3])],
                        'index': i
                    })
        
        # 化学式の生成
        from collections import Counter
        elements = [atom['element'] for atom in atoms]
        element_counts = Counter(elements)
        formula = ''.join([f"{elem}{count if count > 1 else ''}" 
                          for elem, count in sorted(element_counts.items())])
        
        return {
            'formula': formula or 'Unknown',
            'num_atoms': len(atoms),
            'atoms': atoms,
            'properties': {
                'coordinate_type': coordinate_type if atomic_positions_match else 'unknown',
                'element_counts': dict(element_counts)
            }
        }
    
    async def _analyze_generic(self, content: str, file_ext: str) -> Dict[str, Any]:
        """一般的なファイルの解析"""
        return {
            'formula': 'Unknown',
            'num_atoms': 0,
            'atoms': [],
            'properties': {
                'file_format': file_ext,
                'analysis_type': 'generic'
            }
        }
    
    async def convert_structure(
        self, 
        content: bytes, 
        filename: str, 
        target_format: str,
        options: Dict[str, Any] = None
    ) -> Dict[str, Any]:
        """
        構造ファイルを別の形式に変換
        
        Args:
            content: 元ファイル内容
            filename: ファイル名
            target_format: 変換先フォーマット
            options: 変換オプション
            
        Returns:
            Dict[str, Any]: 変換結果
        """
        if options is None:
            options = {}
        
        try:
            # 元の構造を解析
            text_content = content.decode('utf-8', errors='ignore')
            source_ext = Path(filename).suffix.lower()
            
            structure_data = await self.analyze_structure(content, filename, "STRUCTURE")
            
            if target_format == 'xyz':
                converted_content = await self._convert_to_xyz(structure_data, options)
            elif target_format == 'json':
                converted_content = await self._convert_to_json(structure_data, options)
            elif target_format == 'pdb':
                converted_content = await self._convert_to_pdb(structure_data, options)
            else:
                raise ValueError(f"Unsupported target format: {target_format}")
            
            return {
                'content': converted_content.encode('utf-8'),
                'format': target_format,
                'metadata': {
                    'source_format': source_ext,
                    'conversion_options': options
                }
            }
            
        except Exception as e:
            logger.error(f"Structure conversion failed: {e}")
            raise
    
    async def _convert_to_xyz(self, structure_data: Dict[str, Any], options: Dict[str, Any]) -> str:
        """XYZ形式に変換"""
        atoms = structure_data.get('atoms', [])
        num_atoms = len(atoms)
        comment = options.get('comment', f"Converted structure - {structure_data.get('formula', 'Unknown')}")
        
        xyz_lines = [
            str(num_atoms),
            comment
        ]
        
        for atom in atoms:
            pos = atom['position']
            xyz_lines.append(f"{atom['element']:<3} {pos[0]:12.6f} {pos[1]:12.6f} {pos[2]:12.6f}")
        
        return '\n'.join(xyz_lines)
    
    async def _convert_to_json(self, structure_data: Dict[str, Any], options: Dict[str, Any]) -> str:
        """JSON形式に変換"""
        output_data = {
            'format': 'json',
            'structure': structure_data,
            'metadata': {
                'conversion_timestamp': str(datetime.now()),
                'options': options
            }
        }
        
        return json.dumps(output_data, indent=2)
    
    async def _convert_to_pdb(self, structure_data: Dict[str, Any], options: Dict[str, Any]) -> str:
        """PDB形式に変換（簡易版）"""
        atoms = structure_data.get('atoms', [])
        
        pdb_lines = [
            "HEADER    CONVERTED STRUCTURE",
            f"TITLE     {structure_data.get('formula', 'UNKNOWN')}",
        ]
        
        for i, atom in enumerate(atoms, 1):
            pos = atom['position']
            element = atom['element']
            
            # PDBフォーマット（簡易版）
            pdb_line = (
                f"ATOM  {i:5d}  {element:<4} MOL A   1    "
                f"{pos[0]:8.3f}{pos[1]:8.3f}{pos[2]:8.3f}"
                f"  1.00  0.00           {element:>2}"
            )
            pdb_lines.append(pdb_line)
        
        pdb_lines.append("END")
        return '\n'.join(pdb_lines)
    
    async def generate_visualization_data(
        self, 
        content: bytes, 
        filename: str, 
        format: str = 'json'
    ) -> Dict[str, Any]:
        """
        可視化用データを生成
        
        Args:
            content: ファイル内容
            filename: ファイル名
            format: 出力フォーマット
            
        Returns:
            Dict[str, Any]: 可視化データ
        """
        try:
            structure_data = await self.analyze_structure(content, filename, "STRUCTURE")
            
            visualization_data = {
                'atoms': [],
                'bonds': [],
                'properties': structure_data.get('properties', {})
            }
            
            # 原子データの変換
            for atom in structure_data.get('atoms', []):
                element = atom['element']
                visualization_data['atoms'].append({
                    'element': element,
                    'position': atom['position'],
                    'color': self.element_colors.get(element, '#808080'),
                    'radius': self._get_atomic_radius(element),
                    'index': atom.get('index', 0)
                })
            
            # 結合の推定（簡易版）
            bonds = await self._estimate_bonds(structure_data.get('atoms', []))
            visualization_data['bonds'] = bonds
            
            # 分子の境界ボックス計算
            if visualization_data['atoms']:
                positions = [atom['position'] for atom in visualization_data['atoms']]
                bbox = self._calculate_bounding_box(positions)
                visualization_data['bounding_box'] = bbox
            
            return visualization_data
            
        except Exception as e:
            logger.error(f"Visualization data generation failed: {e}")
            return {'error': str(e), 'atoms': [], 'bonds': []}
    
    def _get_atomic_radius(self, element: str) -> float:
        """原子半径を取得（簡易版）"""
        radii = {
            'H': 0.31, 'C': 0.76, 'N': 0.71, 'O': 0.66, 'F': 0.57,
            'Na': 1.66, 'Mg': 1.41, 'Al': 1.21, 'Si': 1.11, 'P': 1.07,
            'S': 1.05, 'Cl': 1.02
        }
        return radii.get(element, 1.0)
    
    async def _estimate_bonds(self, atoms: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        """結合を推定（簡易版）"""
        if len(atoms) < 2:
            return []
        
        bonds = []
        bond_distance_cutoff = 2.0  # Å
        
        for i, atom1 in enumerate(atoms):
            for j, atom2 in enumerate(atoms[i+1:], i+1):
                pos1 = atom1['position']
                pos2 = atom2['position']
                
                distance = math.sqrt(
                    (pos1[0] - pos2[0])**2 + 
                    (pos1[1] - pos2[1])**2 + 
                    (pos1[2] - pos2[2])**2
                )
                
                if distance < bond_distance_cutoff:
                    bonds.append({
                        'atom1_index': i,
                        'atom2_index': j,
                        'distance': distance,
                        'bond_type': 'single'  # 簡易版では全て単結合
                    })
        
        return bonds
    
    def _calculate_bounding_box(self, positions: List[List[float]]) -> Dict[str, Any]:
        """分子の境界ボックスを計算"""
        if not positions:
            return {'min': [0, 0, 0], 'max': [0, 0, 0], 'center': [0, 0, 0]}
        
        min_coords = [min(pos[i] for pos in positions) for i in range(3)]
        max_coords = [max(pos[i] for pos in positions) for i in range(3)]
        center = [(min_coords[i] + max_coords[i]) / 2 for i in range(3)]
        
        return {
            'min': min_coords,
            'max': max_coords,
            'center': center,
            'size': [max_coords[i] - min_coords[i] for i in range(3)]
        }
    
    async def calculate_properties(
        self, 
        content: bytes, 
        filename: str
    ) -> Dict[str, Any]:
        """
        分子の物性を計算
        
        Args:
            content: ファイル内容
            filename: ファイル名
            
        Returns:
            Dict[str, Any]: 計算された物性
        """
        try:
            structure_data = await self.analyze_structure(content, filename, "STRUCTURE")
            atoms = structure_data.get('atoms', [])
            
            if not atoms:
                return {'error': 'No atoms found in structure'}
            
            properties = {}
            
            # 分子量計算
            total_mass = sum(
                self.atomic_masses.get(atom['element'], 0) 
                for atom in atoms
            )
            properties['molecular_weight'] = total_mass
            
            # 重心計算
            center_of_mass = [
                sum(atom['position'][i] for atom in atoms) / len(atoms)
                for i in range(3)
            ]
            properties['center_of_mass'] = center_of_mass
            
            # 慣性モーメント計算（簡易版）
            inertia_tensor = self._calculate_inertia_tensor(atoms)
            properties['inertia_tensor'] = inertia_tensor
            
            # 分子の大きさ（最大距離）
            max_distance = self._calculate_max_distance(atoms)
            properties['max_dimension'] = max_distance
            
            # 元素組成分析
            from collections import Counter
            elements = [atom['element'] for atom in atoms]
            element_counts = Counter(elements)
            properties['element_composition'] = dict(element_counts)
            
            return properties
            
        except Exception as e:
            logger.error(f"Properties calculation failed: {e}")
            return {'error': str(e)}
    
    def _calculate_inertia_tensor(self, atoms: List[Dict[str, Any]]) -> List[List[float]]:
        """慣性テンソル計算（簡易版）"""
        # 重心を原点とした座標系での計算
        center_of_mass = [
            sum(atom['position'][i] for atom in atoms) / len(atoms)
            for i in range(3)
        ]
        
        tensor = [[0.0 for _ in range(3)] for _ in range(3)]
        
        for atom in atoms:
            mass = self.atomic_masses.get(atom['element'], 1.0)
            pos = [atom['position'][i] - center_of_mass[i] for i in range(3)]
            
            # 対角成分
            tensor[0][0] += mass * (pos[1]**2 + pos[2]**2)
            tensor[1][1] += mass * (pos[0]**2 + pos[2]**2)
            tensor[2][2] += mass * (pos[0]**2 + pos[1]**2)
            
            # 非対角成分
            tensor[0][1] = tensor[1][0] -= mass * pos[0] * pos[1]
            tensor[0][2] = tensor[2][0] -= mass * pos[0] * pos[2]
            tensor[1][2] = tensor[2][1] -= mass * pos[1] * pos[2]
        
        return tensor
    
    def _calculate_max_distance(self, atoms: List[Dict[str, Any]]) -> float:
        """原子間の最大距離を計算"""
        max_dist = 0.0
        
        for i, atom1 in enumerate(atoms):
            for atom2 in atoms[i+1:]:
                pos1 = atom1['position']
                pos2 = atom2['position']
                
                distance = math.sqrt(
                    (pos1[0] - pos2[0])**2 + 
                    (pos1[1] - pos2[1])**2 + 
                    (pos1[2] - pos2[2])**2
                )
                
                max_dist = max(max_dist, distance)
        
        return max_dist


from datetime import datetime