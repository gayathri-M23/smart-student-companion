import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  History,
  Layers,
  Loader2,
  Shield,
  Trash2,
  Trophy,
  UserCircle,
} from "lucide-react";
import StudentProfileForm from "../components/StudentProfileForm";
import { useAuth } from "../context/AuthContext";
import { exportStudentData } from "../services/api";

export default function ProfilePage() {
  const navigate = useNavigate();
  const { user, profile, groupHistory, loadProfile, saveProfile, deleteAccount } = useAuth();
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [exporting, setExporting] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  useEffect(() => {
    let mounted = true;
    loadProfile()
      .catch((err) => {
        if (mounted) setServerError(err.message);
      })
      .finally(() => {
        if (mounted) setLoadingProfile(false);
      });
    return () => {
      mounted = false;
    };
  }, [loadProfile]);

  const handleSave = async (payload) => {
    setServerError("");
    setSuccessMessage("");
    setSubmitting(true);
    try {
      const data = await saveProfile(payload);
      setSuccessMessage(data.message);
    } catch (err) {
      setServerError(err.message);
      throw err;
    } finally {
      setSubmitting(false);
    }
  };

  const handleExportData = async () => {
    setExporting(true);
    setServerError("");
    try {
      const data = await exportStudentData();
      const blob = new Blob([JSON.stringify(data, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `ssc_data_${user?.username || "student"}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setServerError(err.message);
    } finally {
      setExporting(false);
    }
  };

  const handleDeleteAccount = async (e) => {
    e.preventDefault();
    setDeleteError("");
    if (!deletePassword) {
      setDeleteError("Please enter your password to confirm permanent deletion.");
      return;
    }
    setDeleting(true);
    try {
      await deleteAccount(deletePassword);
      navigate("/", { replace: true });
    } catch (err) {
      setDeleteError(err.message);
    } finally {
      setDeleting(false);
    }
  };

  if (loadingProfile && !profile) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-6 py-4 shadow-sm">
          <Loader2 className="h-5 w-5 animate-spin text-brand-purple" />
          <span className="text-sm font-semibold text-navy-900">
            Loading your student profile...
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
        {/* Top Summary Banner */}
        <div className="rounded-3xl bg-hero-gradient p-6 sm:p-8 text-white shadow-card">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/15 border border-white/20">
                <UserCircle className="h-8 w-8 text-sky-200" />
              </div>
              <div>
                <h1 className="text-2xl font-extrabold">{profile?.full_name || user?.full_name}</h1>
                <p className="text-sm text-sky-200">
                  @{user?.username} • {user?.email}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-2 text-xs">
                <span className="text-slate-300 block">Learning Group</span>
                <span className="font-bold text-white inline-flex items-center gap-1">
                  <Layers className="h-3.5 w-3.5 text-brand-sky" />
                  {profile?.learning_group}
                </span>
              </div>
              <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-2 text-xs">
                <span className="text-slate-300 block">Preserved Points</span>
                <span className="font-bold text-amber-300 inline-flex items-center gap-1">
                  <Trophy className="h-3.5 w-3.5" />
                  {profile?.total_points ?? 0} pts
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Editable Profile Form */}
        <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-10 shadow-card">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-navy-900">Review &amp; Update Profile</h2>
              <p className="text-xs sm:text-sm text-slate-600">
                Updating your education level or class automatically moves you to the matching group while preserving your points and history.
              </p>
            </div>
            <Link
              to="/dashboard"
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-navy-900 hover:bg-slate-50"
            >
              &larr; Back to Dashboard
            </Link>
          </div>

          {successMessage && (
            <div
              role="status"
              className="mb-6 flex items-center gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-800"
            >
              <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
              <span>{successMessage}</span>
            </div>
          )}

          {profile && (
            <StudentProfileForm
              initialValues={profile}
              mode="edit"
              onSubmit={handleSave}
              submitting={submitting}
              serverError={serverError}
            />
          )}
        </div>

        {/* Learning Group Transition History */}
        <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-card">
          <div className="flex items-center gap-2 mb-4">
            <History className="h-5 w-5 text-brand-purple" />
            <h2 className="text-lg font-bold text-navy-900">
              Academic &amp; Learning Group History
            </h2>
          </div>
          {groupHistory.length === 0 ? (
            <p className="text-sm text-slate-500">No group changes recorded yet.</p>
          ) : (
            <ul className="space-y-3">
              {groupHistory.map((item) => (
                <li
                  key={item.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-2xl border border-slate-100 bg-slate-50 px-4 py-3 text-sm"
                >
                  <div>
                    <span className="font-bold text-navy-900">
                      {item.previous_group
                        ? `${item.previous_group} → ${item.new_group}`
                        : `Joined ${item.new_group}`}
                    </span>
                    <span className="ml-2 text-xs text-slate-600">
                      ({item.new_class_or_year})
                    </span>
                  </div>
                  <span className="text-xs text-slate-500">{item.changed_at}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Data Retention, Export & Account Deletion Controls */}
        <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-card space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-lg font-bold text-navy-900 flex items-center gap-2">
                <Shield className="h-5 w-5 text-brand-purple" />
                Privacy, Data Export &amp; Account Deletion
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Download a copy of your learning records or permanently delete your account and all uploaded files.
              </p>
            </div>
            <button
              type="button"
              disabled={exporting}
              onClick={handleExportData}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-navy-900 hover:bg-slate-50 disabled:opacity-60"
            >
              <Download className="h-4 w-4 text-brand-purple" />
              {exporting ? "Exporting..." : "Export My Data (JSON)"}
            </button>
          </div>

          <form
            onSubmit={handleDeleteAccount}
            className="rounded-2xl border border-red-200 bg-red-50/50 p-5 space-y-3"
          >
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
              <div>
                <h3 className="text-sm font-bold text-red-900">
                  Permanently Delete Account
                </h3>
                <p className="text-xs text-red-700 mt-0.5">
                  This removes your profile, private AI chats, tasks, points, and uploaded report cards permanently. Enter your password to confirm.
                </p>
              </div>
            </div>

            {deleteError && (
              <p className="text-xs font-semibold text-red-700">{deleteError}</p>
            )}

            <div className="flex flex-col sm:flex-row gap-2.5 max-w-lg">
              <input
                type="password"
                value={deletePassword}
                onChange={(e) => setDeletePassword(e.target.value)}
                placeholder="Confirm your current password"
                className="flex-1 rounded-xl border border-red-300 bg-white px-3.5 py-2 text-xs text-navy-900 outline-none"
              />
              <button
                type="submit"
                disabled={deleting}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-700 disabled:opacity-60"
              >
                <Trash2 className="h-3.5 w-3.5" />
                {deleting ? "Deleting..." : "Delete My Account"}
              </button>
            </div>
          </form>
        </div>
    </div>
  );
}
