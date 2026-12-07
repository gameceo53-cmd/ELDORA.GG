import React, { Suspense } from "react";
import { AuthForm } from "@/components/AuthForm";

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="py-24 text-center text-sm text-zinc-400">Loading...</div>
      }
    >
      <AuthForm mode="login" />
    </Suspense>
  );
}
