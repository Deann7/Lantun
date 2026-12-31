"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";

import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { isSupabaseConfigured } from "@/core";
import { cn } from "@/lib/utils";

import { safeNextPath, signUpSchema, type SignUpValues } from "../lib/auth-forms";
import { getBrowserClient } from "../lib/browser-client";

export function LoginForm({ next }: { next?: string }) {
  const t = useTranslations("auth");
  const locale = useLocale();
  const router = useRouter();
  const [mode, setMode] = useState<"signIn" | "signUp">("signIn");
  const [message, setMessage] = useState<{ tone: "error" | "info"; key: string } | null>(
    null,
  );
  const form = useForm<SignUpValues>({
    resolver: zodResolver(signUpSchema),
    defaultValues: { email: "", password: "", role: "patient", displayName: "" },
  });

  const role = useWatch({ control: form.control, name: "role" });

  if (!isSupabaseConfigured()) {
    return <p className="rounded-2xl bg-muted p-4 text-lg">{t("notConfigured")}</p>;
  }

  async function submit(values: SignUpValues) {
    setMessage(null);
    const client = getBrowserClient();

    if (
      mode === "signUp" &&
      values.role === "therapist" &&
      values.displayName.trim() === ""
    ) {
      form.setError("displayName", { message: "required" });
      return;
    }

    if (mode === "signIn") {
      const { data, error } = await client.auth.signInWithPassword({
        email: values.email,
        password: values.password,
      });
      if (error) return setMessage({ tone: "error", key: "invalid" });
      const profile = await client
        .from("profiles")
        .select("role")
        .eq("id", data.user.id)
        .maybeSingle();
      const fallback = profile.data?.role === "therapist" ? "/therapist" : "/settings";
      router.replace(safeNextPath(next, fallback));
      return;
    }

    const { data, error } = await client.auth.signUp({
      email: values.email,
      password: values.password,
      options: {
        data: {
          role: values.role,
          display_name: values.role === "therapist" ? values.displayName.trim() : "",
          locale,
        },
      },
    });
    if (error) return setMessage({ tone: "error", key: "failed" });
    if (!data.session) return setMessage({ tone: "info", key: "confirmEmail" });
    router.replace(
      safeNextPath(next, values.role === "therapist" ? "/therapist" : "/settings"),
    );
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(submit)} className="space-y-5" noValidate>
        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-lg font-bold">{t("email")}</FormLabel>
              <FormControl>
                <Input
                  {...field}
                  type="email"
                  autoComplete="email"
                  className="h-14 rounded-2xl text-lg"
                />
              </FormControl>
              <FormMessage>
                {form.formState.errors.email ? t("emailError") : null}
              </FormMessage>
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="password"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-lg font-bold">{t("password")}</FormLabel>
              <FormControl>
                <Input
                  {...field}
                  type="password"
                  autoComplete={mode === "signIn" ? "current-password" : "new-password"}
                  className="h-14 rounded-2xl text-lg"
                />
              </FormControl>
              <FormDescription className="text-base">{t("passwordHint")}</FormDescription>
              <FormMessage>
                {form.formState.errors.password ? t("passwordError") : null}
              </FormMessage>
            </FormItem>
          )}
        />

        {mode === "signUp" ? (
          <>
            <fieldset className="space-y-2">
              <legend className="text-lg font-bold">{t("role")}</legend>
              <div
                role="radiogroup"
                aria-label={t("role")}
                className="grid grid-cols-2 gap-2"
              >
                {(["patient", "therapist"] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    role="radio"
                    aria-checked={role === r}
                    onClick={() => form.setValue("role", r)}
                    className={cn(
                      "tap-target rounded-2xl border-2 px-2 py-2 text-base font-bold outline-none focus-visible:ring-3 focus-visible:ring-ring",
                      role === r
                        ? "border-primary-pressed bg-primary text-primary-foreground"
                        : "border-input bg-card hover:bg-muted",
                    )}
                  >
                    {r === "patient" ? t("rolePatient") : t("roleTherapist")}
                  </button>
                ))}
              </div>
            </fieldset>
            {role === "therapist" ? (
              <FormField
                control={form.control}
                name="displayName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-lg font-bold">
                      {t("displayName")}
                    </FormLabel>
                    <FormControl>
                      <Input {...field} className="h-14 rounded-2xl text-lg" />
                    </FormControl>
                    <FormMessage>
                      {form.formState.errors.displayName ? t("nameError") : null}
                    </FormMessage>
                  </FormItem>
                )}
              />
            ) : null}
          </>
        ) : null}

        {message ? (
          <p
            role={message.tone === "error" ? "alert" : "status"}
            className={
              message.tone === "error" ? "font-bold text-destructive" : "font-bold"
            }
          >
            {t(message.key as "invalid" | "failed" | "confirmEmail")}
          </p>
        ) : null}

        <Button
          type="submit"
          variant="pressable"
          size="xl"
          className="w-full"
          disabled={form.formState.isSubmitting}
        >
          {mode === "signIn" ? t("signIn") : t("signUp")}
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="xl"
          className="w-full text-base"
          onClick={() => {
            setMode(mode === "signIn" ? "signUp" : "signIn");
            setMessage(null);
          }}
        >
          {mode === "signIn" ? t("toSignUp") : t("toSignIn")}
        </Button>
      </form>
    </Form>
  );
}
