"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { fetchJson } from "@/lib/fetch/json";

export default function NewSchoolForm() {
  const router = useRouter();
  const [form, setForm] = useState({
    name: "",
    contactEmail: "",
    contactPhone: "",
    address: "",
    adminEmail: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  function update<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setLoading(true);

    const result = await fetchJson<{ adminAssigned: boolean }>("/api/admin/schools", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });

    setLoading(false);

    if (!result.ok) {
      setError(result.error || "Failed to create school");
      return;
    }

    if (form.adminEmail && !result.data?.adminAssigned) {
      setSuccess(
        "School created, but no account was found for that admin email — they can be assigned later once they sign up."
      );
    } else {
      setSuccess("School created.");
    }

    setTimeout(() => router.push("/admin"), 1500);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-neutral-700 mb-1">School name</label>
        <input
          type="text"
          required
          value={form.name}
          onChange={(e) => update("name", e.target.value)}
          className="w-full rounded-lg border border-neutral-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-neutral-700 mb-1">Contact email</label>
        <input
          type="email"
          required
          value={form.contactEmail}
          onChange={(e) => update("contactEmail", e.target.value)}
          className="w-full rounded-lg border border-neutral-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-neutral-700 mb-1">
          Contact phone (optional)
        </label>
        <input
          type="tel"
          value={form.contactPhone}
          onChange={(e) => update("contactPhone", e.target.value)}
          className="w-full rounded-lg border border-neutral-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-neutral-700 mb-1">
          Address (optional)
        </label>
        <input
          type="text"
          value={form.address}
          onChange={(e) => update("address", e.target.value)}
          className="w-full rounded-lg border border-neutral-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
      </div>

      <hr className="border-neutral-200" />

      <div>
        <label className="block text-sm font-medium text-neutral-700 mb-1">
          Assign school admin by email (optional)
        </label>
        <input
          type="email"
          placeholder="Must already have a Skill Forge account"
          value={form.adminEmail}
          onChange={(e) => update("adminEmail", e.target.value)}
          className="w-full rounded-lg border border-neutral-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}
      {success && <p className="text-sm text-green-600">{success}</p>}

      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-lg bg-indigo-600 text-white py-2.5 font-medium hover:bg-indigo-700 transition disabled:opacity-50"
      >
        {loading ? "Creating…" : "Create school"}
      </button>
    </form>
  );
}
