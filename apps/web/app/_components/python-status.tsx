"use client";

import React from 'react';
import { usePythonHealthCheck } from '~/lib/atom-types-async';

/**
 * Python API接続状況を表示するコンポーネント
 */
export function PythonStatus() {
  const { data: health, isLoading, error } = usePythonHealthCheck();

  if (isLoading) {
    return (
      <div className="text-sm text-gray-500">
        Python API 接続確認中...
      </div>
    );
  }

  if (error || !health?.pythonAvailable) {
    return (
      <div className="text-sm text-orange-600 bg-orange-50 px-2 py-1 rounded">
        Python API 利用不可 (フォールバック動作中)
      </div>
    );
  }

  return (
    <div className="text-sm text-green-600 bg-green-50 px-2 py-1 rounded">
      Python API 接続済み
      {health.aseAvailable && " | ASE利用可能"}
    </div>
  );
}