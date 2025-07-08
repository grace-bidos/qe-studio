import { signOut } from "~/server/auth";

export default function PendingApprovalPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50">
      <div className="w-full max-w-md rounded-lg bg-white p-8 shadow-md">
        <div className="text-center">
          <h1 className="mb-4 text-2xl font-bold text-gray-900">
            承認待ちです
          </h1>
          <p className="mb-6 text-gray-600">
            あなたのアカウントは管理者による承認を待っています。
            承認が完了するまで、アプリケーションにアクセスできません。
          </p>
          <p className="mb-6 text-sm text-gray-500">
            承認には時間がかかる場合があります。
            しばらくお待ちください。
          </p>
          <form
            action={async () => {
              "use server";
              await signOut();
            }}
          >
            <button
              type="submit"
              className="w-full rounded-md bg-red-600 px-4 py-2 text-white hover:bg-red-700"
            >
              ログアウト
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}