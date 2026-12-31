"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";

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

import { createProfileFormSchema, type ProfileFormValues } from "../lib/profile-form";

export function ProfileStep({
  initial,
  onNext,
  onBack,
}: {
  initial: ProfileFormValues;
  onNext: (values: ProfileFormValues) => void;
  onBack: () => void;
}) {
  const t = useTranslations("onboarding");
  const maxYear = new Date().getFullYear();
  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(createProfileFormSchema(maxYear)),
    defaultValues: initial,
    mode: "onSubmit",
  });

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onNext)} className="space-y-6" noValidate>
        <h2 className="text-2xl font-extrabold">{t("aliasTitle")}</h2>
        <FormField
          control={form.control}
          name="alias"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-lg font-bold">{t("aliasLabel")}</FormLabel>
              <FormControl>
                <Input
                  {...field}
                  autoComplete="off"
                  className="h-14 rounded-2xl text-lg"
                />
              </FormControl>
              <FormDescription className="text-base">{t("aliasHint")}</FormDescription>
              <FormMessage>
                {form.formState.errors.alias ? t("aliasError") : null}
              </FormMessage>
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="birthYear"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-lg font-bold">{t("birthYearLabel")}</FormLabel>
              <FormControl>
                <Input
                  {...field}
                  inputMode="numeric"
                  maxLength={4}
                  className="h-14 rounded-2xl text-lg"
                />
              </FormControl>
              <FormDescription className="text-base">
                {t("birthYearHint")}
              </FormDescription>
              <FormMessage>
                {form.formState.errors.birthYear
                  ? t("birthYearError", { max: maxYear })
                  : null}
              </FormMessage>
            </FormItem>
          )}
        />
        <div className="flex gap-3">
          <Button type="button" variant="outline" size="xl" onClick={onBack}>
            {t("back")}
          </Button>
          <Button type="submit" variant="pressable" size="xl" className="flex-1">
            {t("next")}
          </Button>
        </div>
      </form>
    </Form>
  );
}
