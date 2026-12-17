
import { useEffect, useState, useRef } from "react";
import {
  User,
  Mail,
  CalendarDays,
  Lock,
  Save,
  ShieldCheck,
  Bell,
  Camera,
  Trash2,
  AlertTriangle,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

import { useAuth } from "../context/AuthContext";
import type { AuthUser } from "../context/AuthContext";
import api from "../services/api";

const inputClass =
  "w-full rounded-xl border border-border bg-surface-secondary px-4 py-3 text-sm text-foreground outline-none transition placeholder:text-muted focus:border-brand focus:ring-2 focus:ring-brand/20";

const labelClass = "mb-2 block text-sm font-semibold text-foreground";

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

const allowedImageTypes = ["image/jpeg", "image/png", "image/webp"];

export default function Profile() {
  const navigate = useNavigate();
  const { user, updateUser, clearUser } = useAuth();

  const fileInputRef = useRef<HTMLInputElement>(null);

  const [displayName, setDisplayName] = useState("");

  // Keep the saved preference for API compatibility.
  // Theme switching is controlled from the application header.
  const [theme, setTheme] = useState("system");

  const [emailNotifications, setEmailNotifications] = useState(true);
  const [pushNotifications, setPushNotifications] = useState(true);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [profileLoading, setProfileLoading] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [imageLoading, setImageLoading] = useState(false);

  const [profileMessage, setProfileMessage] = useState("");
  const [profileError, setProfileError] = useState("");
  const [passwordMessage, setPasswordMessage] = useState("");
  const [passwordError, setPasswordError] = useState("");

  const [imageMessage, setImageMessage] = useState("");
  const [imageError, setImageError] = useState("");
  const [imagePreview, setImagePreview] = useState("");

  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [deleteConfirmation, setDeleteConfirmation] = useState("");
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  useEffect(() => {
    if (user) {
      setDisplayName(user.displayName);

      if (user.preferences) {
        setTheme(user.preferences.theme);
        setEmailNotifications(user.preferences.emailNotifications);
        setPushNotifications(user.preferences.pushNotifications);
      }
    }
  }, [user]);

  useEffect(() => {
    return () => {
      if (imagePreview) {
        URL.revokeObjectURL(imagePreview);
      }
    };
  }, [imagePreview]);

  // Upload the selected profile picture automatically.
  const handleImageUpload = async (file: File) => {
    setImageLoading(true);
    setImageError("");
    setImageMessage("Uploading your picture...");

    try {
      const formData = new FormData();
      formData.append("profileImage", file);

      const response = await api.post("/users/profile-image", formData, {
        headers: {
          "Content-Type": undefined,
        },
      });

      const updatedUser: AuthUser = response.data.user;

      updateUser(updatedUser);
      setImagePreview("");

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

      setImageMessage(
        "Your profile picture has been updated successfully."
      );
    } catch (error: any) {
      setImageMessage("");
      setImageError(
        error.response?.data?.message ||
          "Unable to upload your profile picture."
      );
    } finally {
      setImageLoading(false);
    }
  };

  // Select, validate, preview, and automatically upload a profile picture.
  const handleImageSelection = (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];

    setImageError("");
    setImageMessage("");

    if (!file) return;

    if (!allowedImageTypes.includes(file.type)) {
      setImageError("Please select a JPG, PNG, or WEBP image.");
      event.target.value = "";
      return;
    }

    if (file.size > MAX_IMAGE_SIZE) {
      setImageError("Your image must be smaller than 5 MB.");
      event.target.value = "";
      return;
    }

    const previewUrl = URL.createObjectURL(file);

    setImagePreview(previewUrl);

    handleImageUpload(file);
  };

  const handleProfileUpdate = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    setProfileLoading(true);
    setProfileMessage("");
    setProfileError("");

    try {
      const response = await api.patch("/users/profile", {
        displayName,
        preferences: {
          theme,
          emailNotifications,
          pushNotifications,
        },
      });

      const updatedUser: AuthUser = response.data.user;

      updateUser(updatedUser);
      setProfileMessage("Your profile has been updated successfully.");
    } catch (error: any) {
      setProfileError(
        error.response?.data?.message || "Unable to update your profile."
      );
    } finally {
      setProfileLoading(false);
    }
  };

  const handlePasswordChange = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    setPasswordMessage("");
    setPasswordError("");

    if (newPassword !== confirmPassword) {
      setPasswordError("Your new passwords do not match.");
      return;
    }

    if (newPassword.length < 8) {
      setPasswordError(
        "Your new password must contain at least 8 characters."
      );
      return;
    }

    setPasswordLoading(true);

    try {
      const response = await api.patch("/users/change-password", {
        currentPassword,
        newPassword,
      });

      setPasswordMessage(response.data.message);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (error: any) {
      setPasswordError(
        error.response?.data?.message || "Unable to change your password."
      );
    } finally {
      setPasswordLoading(false);
    }
  };

  const handleAccountDeletion = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    setDeleteError("");

    if (deleteConfirmation !== "DELETE") {
      setDeleteError('Please type "DELETE" exactly to confirm.');
      return;
    }

    if (!deletePassword) {
      setDeleteError("Please enter your current password.");
      return;
    }

    setDeleteLoading(true);

    try {
      await api.delete("/users/account", {
        data: {
          currentPassword: deletePassword,
        },
      });

      clearUser();
      navigate("/login", { replace: true });
    } catch (error: any) {
      setDeleteError(
        error.response?.data?.message ||
          "Unable to delete your account. Please try again."
      );
    } finally {
      setDeleteLoading(false);
    }
  };

  const handleCloseDeleteDialog = () => {
    if (deleteLoading) return;

    setShowDeleteDialog(false);
    setDeletePassword("");
    setDeleteConfirmation("");
    setDeleteError("");
  };

  const getInitials = () => {
    if (!user) return "U";

    return user.displayName
      .split(" ")
      .map((part) => part.charAt(0))
      .join("")
      .slice(0, 2)
      .toUpperCase();
  };

  const formattedDate =
    user && user.createdAt
      ? new Date(user.createdAt).toLocaleDateString(undefined, {
          year: "numeric",
          month: "long",
          day: "numeric",
        })
      : "Not available";

  if (!user) {
    return null;
  }

  return (
    <div className="mx-auto max-w-5xl space-y-7 pb-10 text-foreground">
      {/* Page heading */}
      <div>
        <p className="text-sm font-medium text-muted">Your account</p>

        <h1 className="mt-1 font-heading text-3xl font-extrabold text-foreground">
          My Profile
        </h1>

        <p className="mt-2 text-sm text-muted">
          Manage your personal information and account preferences.
        </p>
      </div>

      {/* Profile overview */}
      <section className="rounded-3xl border border-border bg-surface p-6 shadow-sm sm:p-8">
        <div className="flex flex-col items-center gap-5 sm:flex-row">
          <div className="relative">
            <div className="flex h-28 w-28 shrink-0 items-center justify-center overflow-hidden rounded-full border-4 border-brand/20 bg-surface-secondary text-2xl font-extrabold text-brand">
              {imagePreview ? (
                <img
                  src={imagePreview}
                  alt="Selected profile preview"
                  className="h-full w-full object-cover"
                />
              ) : user.profileImage ? (
                <img
                  src={user.profileImage}
                  alt="Profile"
                  className="h-full w-full object-cover"
                />
              ) : (
                getInitials()
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                if (fileInputRef.current) {
                  fileInputRef.current.click();
                }
              }}
              disabled={imageLoading}
              className="absolute bottom-0 right-0 flex h-9 w-9 items-center justify-center rounded-full border-2 border-surface bg-brand text-white shadow-md transition hover:bg-brand-dark disabled:opacity-50"
              title="Choose profile picture"
            >
              <Camera size={16} />
            </button>
          </div>

          <div className="flex-1 text-center sm:text-left">
            <h2 className="font-heading text-2xl font-extrabold text-foreground">
              {user.displayName}
            </h2>

            <p className="mt-1 text-sm text-muted">{user.email}</p>

            <div className="mt-3 inline-flex items-center gap-2 rounded-full bg-green-500/10 px-3 py-1.5 text-xs font-semibold text-green-600 dark:text-green-400">
              <ShieldCheck size={14} />
              {user.isEmailVerified ? "Verified account" : "Account active"}
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleImageSelection}
              className="hidden"
            />

            <p className="mt-3 text-xs text-muted">
              Click the camera icon to change your picture. JPG, PNG, or WEBP.
              Maximum file size: 5 MB.
            </p>

            {imageError && (
              <p className="mt-3 rounded-xl bg-red-500/10 p-3 text-sm text-red-500">
                {imageError}
              </p>
            )}

            {imageMessage && (
              <p
                className={`mt-3 text-sm ${
                  imageLoading
                    ? "text-muted"
                    : "text-green-600 dark:text-green-400"
                }`}
              >
                {imageMessage}
              </p>
            )}
          </div>
        </div>

        <div className="mt-7 grid gap-4 border-t border-border pt-6 sm:grid-cols-2">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-brand/10 p-3 text-brand">
              <Mail size={19} />
            </div>

            <div>
              <p className="text-xs text-muted">Email address</p>
              <p className="text-sm font-semibold text-foreground">
                {user.email}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-violet-500/10 p-3 text-violet-500">
              <CalendarDays size={19} />
            </div>

            <div>
              <p className="text-xs text-muted">Member since</p>
              <p className="text-sm font-semibold text-foreground">
                {formattedDate}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Personal information */}
      <section className="rounded-3xl border border-border bg-surface p-6 shadow-sm sm:p-8">
        <div className="mb-6 flex items-center gap-3">
          <div className="rounded-xl bg-brand/10 p-3 text-brand">
            <User size={20} />
          </div>

          <div>
            <h2 className="font-heading text-lg font-extrabold text-foreground">
              Personal Information
            </h2>

            <p className="text-xs text-muted">
              Update your personal details.
            </p>
          </div>
        </div>

        <form onSubmit={handleProfileUpdate} className="space-y-5">
          <div>
            <label className={labelClass}>Display Name</label>

            <input
              type="text"
              value={displayName}
              onChange={(event) => setDisplayName(event.target.value)}
              className={inputClass}
              minLength={2}
              maxLength={50}
              required
            />
          </div>

          <div>
            <label className={labelClass}>Email Address</label>

            <input
              type="email"
              value={user.email}
              disabled
              className={`${inputClass} cursor-not-allowed opacity-60`}
            />

            <p className="mt-1 text-xs text-muted">
              Your email address cannot currently be changed.
            </p>
          </div>

          {/* Account preferences */}
          <div className="rounded-2xl bg-surface-secondary p-5">
            <h3 className="mb-4 font-semibold text-foreground">
              Account Preferences
            </h3>

            <div className="space-y-4">
              <label className="flex cursor-pointer items-center justify-between gap-4">
                <span className="flex items-center gap-3">
                  <Mail size={18} className="text-brand" />

                  <span>
                    <span className="block text-sm font-semibold text-foreground">
                      Email Notifications
                    </span>

                    <span className="text-xs text-muted">
                      Receive updates through email.
                    </span>
                  </span>
                </span>

                <input
                  type="checkbox"
                  checked={emailNotifications}
                  onChange={(event) =>
                    setEmailNotifications(event.target.checked)
                  }
                  className="h-5 w-5 accent-[#E78348]"
                />
              </label>

              <label className="flex cursor-pointer items-center justify-between gap-4">
                <span className="flex items-center gap-3">
                  <Bell size={18} className="text-violet-500" />

                  <span>
                    <span className="block text-sm font-semibold text-foreground">
                      Push Notifications
                    </span>

                    <span className="text-xs text-muted">
                      Enable desktop notification preferences.
                    </span>
                  </span>
                </span>

                <input
                  type="checkbox"
                  checked={pushNotifications}
                  onChange={(event) =>
                    setPushNotifications(event.target.checked)
                  }
                  className="h-5 w-5 accent-[#E78348]"
                />
              </label>
            </div>
          </div>

          {profileError && (
            <p className="rounded-xl bg-red-500/10 p-3 text-sm text-red-500">
              {profileError}
            </p>
          )}

          {profileMessage && (
            <p className="rounded-xl bg-green-500/10 p-3 text-sm text-green-600 dark:text-green-400">
              {profileMessage}
            </p>
          )}

          <button
            type="submit"
            disabled={profileLoading}
            className="flex items-center justify-center gap-2 rounded-xl bg-brand px-6 py-3 text-sm font-bold text-white transition hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Save size={17} />
            {profileLoading ? "Saving..." : "Save Changes"}
          </button>
        </form>
      </section>

      {/* Change password */}
      <section className="rounded-3xl border border-border bg-surface p-6 shadow-sm sm:p-8">
        <div className="mb-6 flex items-center gap-3">
          <div className="rounded-xl bg-violet-500/10 p-3 text-violet-500">
            <Lock size={20} />
          </div>

          <div>
            <h2 className="font-heading text-lg font-extrabold text-foreground">
              Change Password
            </h2>

            <p className="text-xs text-muted">
              Keep your account secure with a strong password.
            </p>
          </div>
        </div>

        <form onSubmit={handlePasswordChange} className="space-y-5">
          <div>
            <label className={labelClass}>Current Password</label>

            <input
              type="password"
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
              className={inputClass}
              autoComplete="current-password"
              required
            />
          </div>

          <div>
            <label className={labelClass}>New Password</label>

            <input
              type="password"
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              className={inputClass}
              minLength={8}
              maxLength={72}
              autoComplete="new-password"
              required
            />
          </div>

          <div>
            <label className={labelClass}>Confirm New Password</label>

            <input
              type="password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              className={inputClass}
              minLength={8}
              maxLength={72}
              autoComplete="new-password"
              required
            />
          </div>

          {passwordError && (
            <p className="rounded-xl bg-red-500/10 p-3 text-sm text-red-500">
              {passwordError}
            </p>
          )}

          {passwordMessage && (
            <p className="rounded-xl bg-green-500/10 p-3 text-sm text-green-600 dark:text-green-400">
              {passwordMessage}
            </p>
          )}

          <button
            type="submit"
            disabled={passwordLoading}
            className="flex items-center justify-center gap-2 rounded-xl bg-foreground px-6 py-3 text-sm font-bold text-background transition hover:opacity-80 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Lock size={16} />
            {passwordLoading ? "Updating..." : "Update Password"}
          </button>
        </form>
      </section>

      {/* Danger Zone */}
      <section className="rounded-3xl border border-red-500/30 bg-surface p-6 shadow-sm sm:p-8">
        <div className="flex items-start gap-3">
          <div className="rounded-xl bg-red-500/10 p-3 text-red-500">
            <AlertTriangle size={21} />
          </div>

          <div className="flex-1">
            <h2 className="font-heading text-lg font-extrabold text-red-500">
              Danger Zone
            </h2>

            <p className="mt-2 text-sm leading-6 text-muted">
              Permanently delete your TimeKeeper account and its associated
              schedules, deadlines, reminders, notifications, and profile
              picture. This action cannot be undone.
            </p>

            <button
              type="button"
              onClick={() => {
                setDeleteError("");
                setShowDeleteDialog(true);
              }}
              className="mt-5 flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-5 py-3 text-sm font-bold text-red-500 transition hover:bg-red-500/20"
            >
              <Trash2 size={17} />
              Delete My Account
            </button>
          </div>
        </div>
      </section>

      {/* Account deletion confirmation dialog */}
      {showDeleteDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-account-title"
            className="w-full max-w-md rounded-3xl border border-border bg-surface p-6 shadow-2xl sm:p-8"
          >
            <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-red-500/10 text-red-500">
              <AlertTriangle size={27} />
            </div>

            <h2
              id="delete-account-title"
              className="font-heading text-xl font-extrabold text-foreground"
            >
              Delete your account?
            </h2>

            <p className="mt-3 text-sm leading-6 text-muted">
              This permanently deletes your account and associated data.
              You will not be able to recover it.
            </p>

            <form
              onSubmit={handleAccountDeletion}
              className="mt-6 space-y-4"
            >
              <div>
                <label className={labelClass}>Current Password</label>

                <input
                  type="password"
                  value={deletePassword}
                  onChange={(event) =>
                    setDeletePassword(event.target.value)
                  }
                  className={inputClass}
                  autoComplete="current-password"
                  placeholder="Enter your current password"
                  required
                />
              </div>

              <div>
                <label className={labelClass}>
                  Type DELETE to confirm
                </label>

                <input
                  type="text"
                  value={deleteConfirmation}
                  onChange={(event) =>
                    setDeleteConfirmation(event.target.value)
                  }
                  className={inputClass}
                  placeholder="DELETE"
                  autoComplete="off"
                  required
                />
              </div>

              {deleteError && (
                <p className="rounded-xl bg-red-500/10 p-3 text-sm text-red-500">
                  {deleteError}
                </p>
              )}

              <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={handleCloseDeleteDialog}
                  disabled={deleteLoading}
                  className="rounded-xl border border-border px-5 py-3 text-sm font-semibold text-muted transition hover:bg-surface-secondary disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={deleteLoading}
                  className="flex items-center justify-center gap-2 rounded-xl bg-red-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <Trash2 size={16} />
                  {deleteLoading ? "Deleting..." : "Permanently Delete"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
