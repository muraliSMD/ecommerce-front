"use client";

import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useSettingsStore } from "@/store/settingsStore";
import ConfirmationModal from "@/components/ConfirmationModal";
import { SectionLoader } from "@/components/Loader";
import toast from "react-hot-toast";
import {
  FiShield,
  FiPower,
  FiUserPlus,
  FiEdit2,
  FiTrash2,
  FiX,
  FiEye,
  FiEyeOff,
  FiCheckCircle,
  FiSlash,
  FiSave,
  FiUsers,
} from "react-icons/fi";

export default function SuperAdminClient({ currentUserId }) {
  const queryClient = useQueryClient();
  const fetchSettings = useSettingsStore((state) => state.fetchSettings);

  // App status form state
  const [deactivatedTitle, setDeactivatedTitle] = useState("Service Temporarily Unavailable");
  const [deactivatedMessage, setDeactivatedMessage] = useState(
    "This web application is currently deactivated. Please contact the administrator for assistance."
  );
  const [confirmDeactivateOpen, setConfirmDeactivateOpen] = useState(false);

  // Admin modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAdmin, setEditingAdmin] = useState(null);
  const [adminToDelete, setAdminToDelete] = useState(null);
  const [showPassword, setShowPassword] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    role: "admin",
  });

  // Fetch App Status
  const { data: appStatus, isLoading: isStatusLoading } = useQuery({
    queryKey: ["superadmin-app-status"],
    queryFn: async () => {
      const { data } = await api.get("/superadmin/app-status");
      return data;
    },
  });

  useEffect(() => {
    if (appStatus) {
      setDeactivatedTitle(appStatus.deactivatedTitle || "Service Temporarily Unavailable");
      setDeactivatedMessage(
        appStatus.deactivatedMessage ||
          "This web application is currently deactivated. Please contact the administrator for assistance."
      );
    }
  }, [appStatus]);

  // Fetch Admin Accounts
  const { data: admins = [], isLoading: isAdminsLoading } = useQuery({
    queryKey: ["superadmin-admins"],
    queryFn: async () => {
      const { data } = await api.get("/superadmin/admins");
      return data;
    },
  });

  // Update App Status Mutation
  const updateAppStatusMutation = useMutation({
    mutationFn: async (payload) => {
      const { data } = await api.put("/superadmin/app-status", payload);
      return data;
    },
    onSuccess: (updated) => {
      queryClient.setQueryData(["superadmin-app-status"], (prev) => ({
        ...prev,
        ...updated,
      }));
      queryClient.invalidateQueries({ queryKey: ["superadmin-app-status"] });
      fetchSettings();
      setConfirmDeactivateOpen(false);
      toast.success(
        updated.isAppActive
          ? "Web application is now ACTIVE"
          : "Web application has been DEACTIVATED"
      );
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || "Failed to update application status");
    },
  });

  // Create Admin Mutation
  const createAdminMutation = useMutation({
    mutationFn: async (payload) => {
      const { data } = await api.post("/superadmin/admins", payload);
      return data;
    },
    onSuccess: (created) => {
      queryClient.setQueryData(["superadmin-admins"], (old) =>
        Array.isArray(old) ? [created, ...old] : [created]
      );
      queryClient.invalidateQueries({ queryKey: ["superadmin-admins"] });
      toast.success("Admin account created!");
      closeModal();
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || "Failed to create admin");
    },
  });

  // Update Admin Mutation
  const updateAdminMutation = useMutation({
    mutationFn: async ({ id, payload }) => {
      const { data } = await api.put(`/superadmin/admins/${id}`, payload);
      return data;
    },
    onSuccess: (updated) => {
      queryClient.setQueryData(["superadmin-admins"], (old) =>
        Array.isArray(old) ? old.map((a) => (a._id === updated._id ? updated : a)) : old
      );
      queryClient.invalidateQueries({ queryKey: ["superadmin-admins"] });
      toast.success("Admin account updated!");
      closeModal();
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || "Failed to update admin");
    },
  });

  // Delete Admin Mutation
  const deleteAdminMutation = useMutation({
    mutationFn: async (id) => {
      await api.delete(`/superadmin/admins/${id}`);
      return id;
    },
    onSuccess: (deletedId) => {
      queryClient.setQueryData(["superadmin-admins"], (old) =>
        Array.isArray(old) ? old.filter((a) => a._id !== deletedId) : old
      );
      queryClient.invalidateQueries({ queryKey: ["superadmin-admins"] });
      toast.success("Admin account deleted!");
      setAdminToDelete(null);
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || "Failed to delete admin");
    },
  });

  const openCreateModal = () => {
    setEditingAdmin(null);
    setFormData({ name: "", email: "", password: "", role: "admin" });
    setShowPassword(false);
    setIsModalOpen(true);
  };

  const openEditModal = (admin) => {
    setEditingAdmin(admin);
    setFormData({
      name: admin.name || "",
      email: admin.email || "",
      password: "",
      role: admin.role || "admin",
    });
    setShowPassword(false);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingAdmin(null);
  };

  const handleAdminSubmit = (e) => {
    e.preventDefault();
    if (editingAdmin) {
      const payload = {
        name: formData.name,
        email: formData.email,
        role: formData.role,
      };
      if (formData.password.trim()) {
        payload.password = formData.password;
      }
      updateAdminMutation.mutate({ id: editingAdmin._id, payload });
    } else {
      createAdminMutation.mutate(formData);
    }
  };

  const handleToggleAppStatus = () => {
    const isCurrentlyActive = appStatus?.isAppActive !== false;
    if (isCurrentlyActive) {
      setConfirmDeactivateOpen(true);
    } else {
      updateAppStatusMutation.mutate({
        isAppActive: true,
        deactivatedTitle,
        deactivatedMessage,
      });
    }
  };

  const handleSaveDeactivatedMessage = (e) => {
    e.preventDefault();
    updateAppStatusMutation.mutate({
      isAppActive: appStatus?.isAppActive !== false,
      deactivatedTitle,
      deactivatedMessage,
    });
  };

  if (isStatusLoading || isAdminsLoading) {
    return <SectionLoader className="min-h-[60vh]" />;
  }

  const isAppActive = appStatus?.isAppActive !== false;
  const isSavingAdmin = createAdminMutation.isPending || updateAdminMutation.isPending;

  return (
    <div className="space-y-8 pb-20 max-w-6xl mx-auto">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-gray-900 text-[#d4af64] flex items-center justify-center shadow-lg flex-shrink-0">
            <FiShield size={24} />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-display font-bold text-gray-900">
              Super Admin Control
            </h1>
            <p className="text-gray-500 text-sm">
              Manage application status and administrator accounts
            </p>
          </div>
        </div>
      </div>

      {/* 1. Web Application Status / Kill Switch */}
      <section className="bg-white rounded-3xl sm:rounded-[2.5rem] p-6 sm:p-8 shadow-xl shadow-black/5 border border-gray-100 relative overflow-hidden">
        <div
          className={`absolute top-0 inset-x-0 h-1.5 ${
            isAppActive
              ? "bg-gradient-to-r from-emerald-500 to-teal-400"
              : "bg-gradient-to-r from-red-600 to-orange-500"
          }`}
        />

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-gray-100">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-xl font-display font-bold text-gray-900">
                Web Application Status
              </h2>
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
                  isAppActive
                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                    : "bg-red-50 text-red-700 border border-red-200"
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    isAppActive ? "bg-emerald-500 animate-pulse" : "bg-red-500"
                  }`}
                />
                {isAppActive ? "Live & Active" : "Deactivated"}
              </span>
            </div>
            <p className="text-sm text-gray-500 max-w-2xl">
              {isAppActive
                ? "The storefront and regular admin accounts are active. Deactivating the app will immediately lock both the public storefront and standard admin users while keeping Super Admin access open."
                : "The storefront and regular admin accounts are currently locked. Only Super Admins can access this panel to reactivate the application."}
            </p>
          </div>

          <button
            type="button"
            onClick={handleToggleAppStatus}
            disabled={updateAppStatusMutation.isPending}
            className={`px-6 py-3.5 rounded-2xl font-bold text-sm flex items-center justify-center gap-2.5 transition-all shadow-lg active:scale-95 disabled:opacity-50 flex-shrink-0 ${
              isAppActive
                ? "bg-red-600 hover:bg-red-700 text-white shadow-red-600/20"
                : "bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-600/20"
            }`}
          >
            <FiPower size={18} />
            {updateAppStatusMutation.isPending
              ? "Updating..."
              : isAppActive
              ? "Deactivate Web App"
              : "Activate Web App"}
          </button>
        </div>

        {/* Custom Deactivation Screen Message */}
        <form onSubmit={handleSaveDeactivatedMessage} className="pt-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-500 uppercase tracking-wider block">
                Deactivated Heading
              </label>
              <input
                type="text"
                value={deactivatedTitle}
                onChange={(e) => setDeactivatedTitle(e.target.value)}
                className="w-full bg-gray-50 border border-gray-200/80 px-4 py-2.5 rounded-xl text-sm text-gray-900 outline-none focus:bg-white focus:border-primary focus:ring-2 focus:ring-primary/15"
                placeholder="Service Temporarily Unavailable"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-500 uppercase tracking-wider block">
                Deactivated Message (Shown to Visitors)
              </label>
              <input
                type="text"
                value={deactivatedMessage}
                onChange={(e) => setDeactivatedMessage(e.target.value)}
                className="w-full bg-gray-50 border border-gray-200/80 px-4 py-2.5 rounded-xl text-sm text-gray-900 outline-none focus:bg-white focus:border-primary focus:ring-2 focus:ring-primary/15"
                placeholder="This web application is currently deactivated..."
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={updateAppStatusMutation.isPending}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gray-900 hover:bg-gray-800 text-white text-xs font-bold transition-colors disabled:opacity-50"
            >
              <FiSave size={14} /> Save Message
            </button>
          </div>
        </form>
      </section>

      {/* 2. Admin Account Management */}
      <section className="bg-white rounded-3xl sm:rounded-[2.5rem] p-6 sm:p-8 shadow-xl shadow-black/5 border border-gray-100">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
              <FiUsers size={20} />
            </div>
            <div>
              <h2 className="text-xl font-display font-bold text-gray-900">
                Admin Accounts ({admins.length})
              </h2>
              <p className="text-xs text-gray-500">
                Create, edit, suspend, or remove admin access for this web application
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            className="bg-primary hover:bg-secondary text-white px-5 py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all shadow-lg shadow-primary/20 active:scale-95 w-full sm:w-auto"
          >
            <FiUserPlus size={17} /> Create Admin
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left min-w-[640px]">
            <thead>
              <tr className="text-gray-400 text-xs font-bold uppercase tracking-widest border-b border-gray-100">
                <th className="pb-3.5">Administrator</th>
                <th className="pb-3.5">Role</th>
                <th className="pb-3.5">Status</th>
                <th className="pb-3.5">Created</th>
                <th className="pb-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {admins.map((admin) => {
                const isSelf = String(admin._id) === String(currentUserId);
                const isSuper = admin.role === "superadmin";

                return (
                  <tr key={admin._id} className="hover:bg-gray-50/70 transition-colors">
                    <td className="py-4 pr-4">
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm flex-shrink-0 ${
                            isSuper
                              ? "bg-gray-900 text-[#d4af64]"
                              : "bg-primary/10 text-primary"
                          }`}
                        >
                          {(admin.name || "A").charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="font-bold text-sm text-gray-900 flex items-center gap-2">
                            <span className="truncate">{admin.name}</span>
                            {isSelf && (
                              <span className="text-[10px] font-bold bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">
                                You
                              </span>
                            )}
                          </p>
                          <p className="text-xs text-gray-500 truncate">{admin.email}</p>
                        </div>
                      </div>
                    </td>

                    <td className="py-4 pr-4">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider ${
                          isSuper
                            ? "bg-amber-50 text-amber-800 border border-amber-200"
                            : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                        }`}
                      >
                        {isSuper && <FiShield size={11} />}
                        {isSuper ? "Super Admin" : "Admin"}
                      </span>
                    </td>

                    <td className="py-4 pr-4">
                      {admin.isBanned ? (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-red-600 bg-red-50 px-2.5 py-1 rounded-full">
                          <FiSlash size={12} /> Suspended
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full">
                          <FiCheckCircle size={12} /> Active
                        </span>
                      )}
                    </td>

                    <td className="py-4 pr-4 text-xs text-gray-500">
                      {admin.createdAt ? new Date(admin.createdAt).toLocaleDateString() : "—"}
                    </td>

                    <td className="py-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {!isSelf && (
                          <button
                            type="button"
                            onClick={() =>
                              updateAdminMutation.mutate({
                                id: admin._id,
                                payload: { isBanned: !admin.isBanned },
                              })
                            }
                            disabled={updateAdminMutation.isPending}
                            className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
                              admin.isBanned
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
                                : "bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100"
                            }`}
                          >
                            {admin.isBanned ? "Activate" : "Suspend"}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => openEditModal(admin)}
                          className="p-2 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-colors"
                          title="Edit Admin"
                          aria-label={`Edit ${admin.name}`}
                        >
                          <FiEdit2 size={16} />
                        </button>
                        {!isSelf && (
                          <button
                            type="button"
                            onClick={() => setAdminToDelete(admin)}
                            className="p-2 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-xl transition-colors"
                            title="Delete Admin"
                            aria-label={`Delete ${admin.name}`}
                          >
                            <FiTrash2 size={16} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Create / Edit Admin Modal */}
      {isModalOpen && (
        <div
          className="fixed inset-0 bg-black/55 backdrop-blur-xs z-[100] flex items-center justify-center p-3 sm:p-5"
          onClick={(e) => {
            if (e.target === e.currentTarget && !isSavingAdmin) closeModal();
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="bg-white rounded-3xl w-full max-w-md max-h-[90dvh] shadow-2xl flex flex-col overflow-hidden border border-gray-100"
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 flex-shrink-0">
              <h3 className="text-lg font-display font-bold text-gray-900">
                {editingAdmin ? "Edit Admin Account" : "Create Admin Account"}
              </h3>
              <button
                type="button"
                onClick={closeModal}
                disabled={isSavingAdmin}
                className="p-2 hover:bg-gray-100 rounded-full text-gray-500"
                aria-label="Close modal"
              >
                <FiX size={18} />
              </button>
            </div>

            <form
              id="superadmin-user-form"
              onSubmit={handleAdminSubmit}
              className="flex-1 overflow-y-auto px-6 py-5 space-y-4"
            >
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-500 uppercase tracking-wider block">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Client Admin Name"
                  className="w-full bg-gray-50 border border-gray-200/80 px-4 py-2.5 rounded-xl text-sm text-gray-900 outline-none focus:bg-white focus:border-primary focus:ring-2 focus:ring-primary/15"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-500 uppercase tracking-wider block">
                  Email Address *
                </label>
                <input
                  type="email"
                  required
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="admin@clientdomain.com"
                  className="w-full bg-gray-50 border border-gray-200/80 px-4 py-2.5 rounded-xl text-sm text-gray-900 outline-none focus:bg-white focus:border-primary focus:ring-2 focus:ring-primary/15"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-500 uppercase tracking-wider block">
                  {editingAdmin ? "New Password (Leave blank to keep current)" : "Password *"}
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    required={!editingAdmin}
                    minLength={editingAdmin && !formData.password ? undefined : 6}
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    placeholder={editingAdmin ? "Optional new password" : "Minimum 6 characters"}
                    className="w-full bg-gray-50 border border-gray-200/80 px-4 pr-11 py-2.5 rounded-xl text-sm text-gray-900 outline-none focus:bg-white focus:border-primary focus:ring-2 focus:ring-primary/15"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700"
                    aria-label="Toggle password visibility"
                  >
                    {showPassword ? <FiEyeOff size={16} /> : <FiEye size={16} />}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-500 uppercase tracking-wider block">
                  Role
                </label>
                <select
                  value={formData.role}
                  onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                  disabled={editingAdmin && String(editingAdmin._id) === String(currentUserId)}
                  className="w-full bg-gray-50 border border-gray-200/80 px-4 py-2.5 rounded-xl text-sm text-gray-900 outline-none focus:bg-white focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:opacity-60"
                >
                  <option value="admin">Admin (Store Manager)</option>
                  <option value="superadmin">Super Admin (Full System Owner)</option>
                </select>
              </div>
            </form>

            <div className="flex items-center gap-3 px-6 py-4 border-t border-gray-100 bg-gray-50/70 flex-shrink-0">
              <button
                type="button"
                onClick={closeModal}
                disabled={isSavingAdmin}
                className="flex-1 py-2.5 rounded-xl font-bold text-sm text-gray-600 bg-white border border-gray-200 hover:bg-gray-100 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                form="superadmin-user-form"
                disabled={isSavingAdmin}
                className="flex-1 py-2.5 rounded-xl font-bold text-sm bg-primary text-white hover:bg-secondary transition-colors disabled:opacity-50"
              >
                {isSavingAdmin ? "Saving..." : editingAdmin ? "Update Admin" : "Create Admin"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm App Deactivation Modal */}
      <ConfirmationModal
        isOpen={confirmDeactivateOpen}
        onClose={() => setConfirmDeactivateOpen(false)}
        onConfirm={() =>
          updateAppStatusMutation.mutate({
            isAppActive: false,
            deactivatedTitle,
            deactivatedMessage,
          })
        }
        title="Deactivate Web Application"
        message="Are you sure you want to deactivate this web application? All storefront pages and regular Admin accounts will be locked immediately. Only Super Admins will be able to log in and reactivate it."
        confirmText={updateAppStatusMutation.isPending ? "Deactivating..." : "Deactivate App"}
        type="danger"
      />

      {/* Confirm Delete Admin Modal */}
      {adminToDelete && (
        <ConfirmationModal
          isOpen={!!adminToDelete}
          onClose={() => setAdminToDelete(null)}
          onConfirm={() => deleteAdminMutation.mutate(adminToDelete._id)}
          title="Delete Admin Account"
          message={`Are you sure you want to permanently delete "${adminToDelete.name}" (${adminToDelete.email})? They will immediately lose all admin access.`}
          confirmText={deleteAdminMutation.isPending ? "Deleting..." : "Delete Admin"}
          type="danger"
        />
      )}
    </div>
  );
}
