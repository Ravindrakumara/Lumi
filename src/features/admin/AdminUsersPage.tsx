import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Link } from "react-router-dom";
import { adminApi } from "../../api/adminApi";
import Badge from "../../components/atoms/Badge";
import Button from "../../components/atoms/Button";
import Spinner from "../../components/atoms/Spinner";
import AdminDataTable, { type Column } from "../../components/organisms/AdminDataTable";
import { useAuthStore } from "../../store/authStore";
import DeleteUserDialog from "./DeleteUserDialog";
import ManageSubscriptionDialog from "./ManageSubscriptionDialog";
import type { User } from "../../types";

export default function AdminUsersPage() {
  const { data: users, isLoading } = useQuery({ queryKey: ["admin", "users"], queryFn: adminApi.listUsers });
  const isOwner = useAuthStore((s) => s.user?.admin_role === "root_admin");
  const [deletingUser, setDeletingUser] = useState<User | null>(null);
  const [managingUser, setManagingUser] = useState<User | null>(null);

  const columns: Column<User>[] = [
    {
      key: "name",
      label: "Name",
      render: (row) =>
        isOwner ? (
          <Link to={`/admin/users/${row.id}`} className="font-bold text-brand-700 underline dark:text-brand-300">
            {row.name || row.email}
          </Link>
        ) : (
          row.name
        ),
    },
    { key: "email", label: "Email" },
    {
      key: "is_admin",
      label: "Role",
      render: (row) => <Badge tone={row.is_admin ? "admin" : "neutral"}>{row.is_admin ? "Admin" : "Learner"}</Badge>,
    },
    {
      key: "created_at",
      label: "Joined",
      render: (row) => new Date(row.created_at).toLocaleDateString(),
    },
    {
      key: "actions",
      label: "",
      render: (row) => (
        <div className="flex gap-2">
          <Button variant="secondary" className="whitespace-nowrap" onClick={() => setManagingUser(row)}>
            Manage subscription
          </Button>
          {isOwner && !row.is_admin ? (
            <button
              type="button"
              aria-label={`Delete ${row.name}`}
              onClick={() => setDeletingUser(row)}
              className="rounded-lg px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50 dark:text-red-300 dark:hover:bg-ink-800"
            >
              Delete
            </button>
          ) : null}
        </div>
      ),
    },
  ];

  return (
    <div>
      <h2 className="mb-4 text-xl font-bold text-slate-900 dark:text-ink-100">Users</h2>
      {isLoading ? (
        <Spinner />
      ) : (
        <AdminDataTable columns={columns} rows={users || []} getKey={(row) => row.id} emptyMessage="No users yet." />
      )}

      {deletingUser ? <DeleteUserDialog key={deletingUser.id} user={deletingUser} onClose={() => setDeletingUser(null)} /> : null}
      <ManageSubscriptionDialog
        userId={managingUser?.id ?? null}
        userLabel={managingUser ? `${managingUser.name} (${managingUser.email})` : ""}
        onClose={() => setManagingUser(null)}
      />
    </div>
  );
}
