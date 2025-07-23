import { signOut } from "~/server/auth";

export default function DomainBlockedPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50">
      <div className="w-full max-w-md rounded-lg bg-white p-8 shadow-md">
        <div className="text-center">
          <h1 className="mb-4 text-2xl font-bold text-gray-900">
            アクセスが制限されています
          </h1>
          <p className="mb-6 text-gray-600">
            このアプリケーションは@tokyo.kosen-ac.jpドメインのメールアドレスを持つユーザーのみがアクセスできます。
          </p>
          <p className="mb-6 text-sm text-gray-500">
            許可されたドメインのメールアドレスでサインインしてください。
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