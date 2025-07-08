"use client";

import { api } from "~/trpc/react";

export default function AdminPageClient() {
  const { data: pendingUsers, refetch: refetchPending } = api.admin.getPendingUsers.useQuery();
  const { data: approvedUsers, refetch: refetchApproved } = api.admin.getApprovedUsers.useQuery();
  
  const approveUser = api.admin.approveUser.useMutation({
    onSuccess: () => {
      refetchPending();
      refetchApproved();
    },
  });

  const revokeApproval = api.admin.revokeApproval.useMutation({
    onSuccess: () => {
      refetchPending();
      refetchApproved();
    },
  });

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="mb-8 text-3xl font-bold">ユーザー管理</h1>
      
      {/* Pending Users */}
      <div className="mb-8">
        <h2 className="mb-4 text-2xl font-semibold">承認待ちユーザー</h2>
        <div className="overflow-x-auto">
          <table className="min-w-full bg-white border border-gray-300">
            <thead>
              <tr className="bg-gray-100">
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  ユーザー
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  メールアドレス
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  登録日
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  アクション
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {pendingUsers?.map((user) => (
                <tr key={user.id}>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      {user.image && (
                        <img
                          className="h-10 w-10 rounded-full mr-3"
                          src={user.image}
                          alt={user.name || ""}
                        />
                      )}
                      <div>
                        <div className="text-sm font-medium text-gray-900">
                          {user.name || "名前なし"}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {user.email}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {user.createdAt ? new Date(user.createdAt).toLocaleDateString("ja-JP") : ""}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <button
                      onClick={() => approveUser.mutate({ userId: user.id })}
                      disabled={approveUser.isLoading}
                      className="text-green-600 hover:text-green-900 disabled:opacity-50"
                    >
                      承認
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {pendingUsers?.length === 0 && (
            <p className="text-gray-500 text-center py-4">承認待ちユーザーはいません</p>
          )}
        </div>
      </div>

      {/* Approved Users */}
      <div>
        <h2 className="mb-4 text-2xl font-semibold">承認済みユーザー</h2>
        <div className="overflow-x-auto">
          <table className="min-w-full bg-white border border-gray-300">
            <thead>
              <tr className="bg-gray-100">
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  ユーザー
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  メールアドレス
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  承認日
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  アクション
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {approvedUsers?.map((user) => (
                <tr key={user.id}>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      {user.image && (
                        <img
                          className="h-10 w-10 rounded-full mr-3"
                          src={user.image}
                          alt={user.name || ""}
                        />
                      )}
                      <div>
                        <div className="text-sm font-medium text-gray-900">
                          {user.name || "名前なし"}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {user.email}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {user.approvedAt ? new Date(user.approvedAt).toLocaleDateString("ja-JP") : ""}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <button
                      onClick={() => revokeApproval.mutate({ userId: user.id })}
                      disabled={revokeApproval.isLoading}
                      className="text-red-600 hover:text-red-900 disabled:opacity-50"
                    >
                      承認取り消し
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {approvedUsers?.length === 0 && (
            <p className="text-gray-500 text-center py-4">承認済みユーザーはいません</p>
          )}
        </div>
      </div>
    </div>
  );
}