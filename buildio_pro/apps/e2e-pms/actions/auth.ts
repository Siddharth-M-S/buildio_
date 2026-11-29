"use server";

import { APIError } from "better-auth/api";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { getAuth } from "@/lib/auth";

export async function signIn(_error: string, formData: FormData) {
  const username = formData.get("username");
  const password = formData.get("password");
  if (
    typeof username !== "string" ||
    typeof password !== "string" ||
    !username.trim() ||
    !password
  ) {
    return "Enter your username and password.";
  }
  if (username.length > 30 || password.length > 128) {
    return "Username or password is incorrect.";
  }

  const auth = await getAuth();
  try {
    await auth.api.signInUsername({
      body: { username: username.trim(), password },
      headers: await headers(),
    });
  } catch (error) {
    if (
      error instanceof APIError &&
      (error.status === "BAD_REQUEST" || error.status === "UNAUTHORIZED")
    ) {
      return "Username or password is incorrect.";
    }
    throw error;
  }

  redirect("/dashboard");
}

export async function signOut() {
  const auth = await getAuth();
  await auth.api.signOut({ headers: await headers() });
  redirect("/");
}
