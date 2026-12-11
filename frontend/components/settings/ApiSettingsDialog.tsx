/**
 * API Settings Dialog Component
 */
"use client";

import { useState, useEffect } from "react";
import { Settings, Cloud, CloudOff, Lock, Lightbulb, CheckCircle2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useLanguage } from "@/contexts/LanguageContext";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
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
import {
  getApiSettingsAsync,
  saveApiSettingsAsync,
  clearApiSettings,
  migrateToEncrypted,
  type ApiSettings,
  DEFAULT_API_SETTINGS,
} from "@/lib/storage";
import { useAuth } from "@/contexts/auth-context";
import { getCloudSettings, saveCloudSettings, isCloudSyncEnabled } from "@/lib/user-api";
import { api } from "@/lib/api";
import type { KeyValidationResult } from "@/lib/types";
import type { TranslationKeys } from "@/lib/i18n";
import { ApiKeyHelpLink } from "./ApiKeyHelpLink";
import { DataSourceKeyFields } from "./DataSourceKeyFields";

const formSchema = z.object({
  // All API keys are optional - users only need the ones for their selected models
  openai_api_key: z.string().optional().or(z.literal("")),
  
  // Stock market data APIs
  alpha_vantage_api_key: z.string().optional().or(z.literal("")),  // 美股基本面資料
  finmind_api_key: z.string().optional().or(z.literal("")),  // 台灣股市資料

  // News & social data APIs
  finnhub_api_key: z.string().optional().or(z.literal("")),
  marketaux_api_key: z.string().optional().or(z.literal("")),
  newsapi_api_key: z.string().optional().or(z.literal("")),
  jina_api_key: z.string().optional().or(z.literal("")),
  apify_api_token: z.string().optional().or(z.literal("")),
  lunarcrush_api_key: z.string().optional().or(z.literal("")),
  hf_token: z.string().optional().or(z.literal("")),  // Hugging Face（本地嵌入模型下載）
  
  // LLM Providers
  anthropic_api_key: z.string().optional().or(z.literal("")),
  google_api_key: z.string().optional().or(z.literal("")),
  grok_api_key: z.string().optional().or(z.literal("")),
  deepseek_api_key: z.string().optional().or(z.literal("")),
  qwen_api_key: z.string().optional().or(z.literal("")),
  tauric_api_key: z.string().optional().or(z.literal("")),
  
  // Custom endpoint
  custom_base_url: z.string().optional().or(z.literal("")),
  custom_api_key: z.string().optional().or(z.literal("")),
});

type FormValues = z.infer<typeof formSchema>;

// Maps a key validation result to localized, user-facing copy based on its
// `reason` code. The backend never returns pre-localized messages — it only
// returns machine-readable codes — so this mapping lives on the frontend.
function keyValidationMessage(result: KeyValidationResult, t: TranslationKeys): string {
  if (result.status === "invalid") {
    return t.settings.keyInvalid.replace("{provider}", result.provider);
  }
  switch (result.reason) {
    case "timeout":
    case "network_error":
      return t.settings.keyUnreachable.replace("{provider}", result.provider);
    case "unsupported":
      return t.settings.keyUnverifiedUnsupported.replace("{provider}", result.provider);
    default:
      return t.settings.keyUnverified.replace("{provider}", result.provider);
  }
}

export function ApiSettingsDialog() {
  const [open, setOpen] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [loading, setLoading] = useState(false);
  const [validating, setValidating] = useState(false);
  const [syncStatus, setSyncStatus] = useState<"local" | "cloud" | "syncing">("local");
  const { isAuthenticated } = useAuth();
  const { t } = useLanguage();

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: DEFAULT_API_SETTINGS,
  });

  // Load and decrypt settings when dialog opens
  useEffect(() => {
    if (open) {
      setLoading(true);
      setSaveSuccess(false);
      
      const loadSettings = async () => {
        try {
          // First try to migrate legacy settings
          await migrateToEncrypted();
          
          // If authenticated, try to load from cloud first
          if (isAuthenticated && isCloudSyncEnabled()) {
            setSyncStatus("syncing");
            const cloudSettings = await getCloudSettings();
            if (cloudSettings) {
              form.reset(cloudSettings);
              setSyncStatus("cloud");
              return;
            }
          }
          
          // Fall back to local storage
          const localSettings = await getApiSettingsAsync();
          form.reset(localSettings);
          setSyncStatus(isAuthenticated ? "cloud" : "local");
        } catch (error) {
          console.error("Failed to load settings:", error);
          setSyncStatus("local");
        } finally {
          setLoading(false);
        }
      };
      
      loadSettings();
    }
  }, [open, form, isAuthenticated]);

  const onSubmit = async (values: FormValues) => {
    setLoading(true);
    form.clearErrors();
    try {
      // Encrypt and save settings locally
      await saveApiSettingsAsync(values as ApiSettings);

      // If authenticated, also save to cloud
      if (isAuthenticated && isCloudSyncEnabled()) {
        setSyncStatus("syncing");
        const cloudSaved = await saveCloudSettings(values as ApiSettings);
        setSyncStatus(cloudSaved ? "cloud" : "local");
      }

      setSaveSuccess(true);
      setLoading(false);

      // Best-effort key validation layered on top of the save above. It
      // never blocks or undoes the save that already happened — a failed
      // or unreachable validation just means we can't vouch for the key,
      // not that the save itself failed.
      setValidating(true);
      try {
        const { results } = await api.validateApiKeys({
          openai_api_key: values.openai_api_key || undefined,
          anthropic_api_key: values.anthropic_api_key || undefined,
          google_api_key: values.google_api_key || undefined,
          grok_api_key: values.grok_api_key || undefined,
          deepseek_api_key: values.deepseek_api_key || undefined,
          qwen_api_key: values.qwen_api_key || undefined,
          tauric_api_key: values.tauric_api_key || undefined,
          custom_base_url: values.custom_base_url || undefined,
          custom_api_key: values.custom_api_key || undefined,
          alpha_vantage_api_key: values.alpha_vantage_api_key || undefined,
          finmind_api_key: values.finmind_api_key || undefined,
        });

        const problems = Object.entries(results).filter(
          ([, r]) => r.status === "invalid" || r.status === "unknown"
        );

        if (problems.length > 0) {
          for (const [field, result] of problems) {
            form.setError(field as keyof FormValues, {
              type: result.status === "invalid" ? "invalid_key" : "unknown_key",
              message: keyValidationMessage(result, t),
            });
          }
          // Leave the dialog open so the user can see which key(s) need attention.
        } else {
          setTimeout(() => {
            setSaveSuccess(false);
            setOpen(false);
          }, 1500);
        }
      } catch (validationError) {
        // Validation endpoint itself unreachable — settings are already
        // saved, so don't claim anything about key validity either way.
        console.error("Key validation request failed:", validationError);
        setTimeout(() => {
          setSaveSuccess(false);
          setOpen(false);
        }, 1500);
      } finally {
        setValidating(false);
      }
    } catch (error) {
      console.error("Failed to save settings:", error);
      setLoading(false);
    }
  };

  const handleClear = () => {
    clearApiSettings();
    form.reset(DEFAULT_API_SETTINGS);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {/* @ts-ignore - React 19 type compatibility issue with Radix UI */}
      <DialogTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="text-muted-foreground hover:bg-secondary hover:text-foreground "
          title={t.settings.title}
        >
          <Settings className="h-5 w-5" />
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{t.settings.apiConfiguration}</DialogTitle>
          <DialogDescription>
            {t.settings.description}
            <span className="flex items-center gap-1.5 mt-1 text-xs text-deep-green dark:text-pale-green ">
              <Lock className="w-3.5 h-3.5 shrink-0" />
              {t.settings.encryptionEnabled}
            </span>
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-start gap-2 bg-secondary border border-border rounded-lg p-3 text-deep-green dark:text-pale-green text-sm">
                <Lightbulb className="w-4 h-4 mt-0.5 shrink-0" />
                <span>{t.settings.onlyFillNeeded}</span>
              </div>
            </div>

            {/* Stock Market Data APIs Section */}
            <div className="space-y-4 border-t pt-4">
              <h3 className="text-lg font-semibold text-muted-foreground">
                {t.settings.stockMarketApis}
              </h3>

              {/* FinMind API Key - Taiwan Stocks */}
              <FormField
                control={form.control}
                name="finmind_api_key"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t.settings.finmindToken}</FormLabel>
                    <FormControl>
                      <Input
                        type="password"
                        placeholder={t.settings.finmindPlaceholder}
                        {...field}
                      />
                    </FormControl>
                    <FormDescription>
                      {t.settings.finmindDesc}
                      <ApiKeyHelpLink field="finmind_api_key" />
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Alpha Vantage API Key - US Stocks */}
              <FormField
                control={form.control}
                name="alpha_vantage_api_key"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t.settings.alphaVantageKey}</FormLabel>
                    <FormControl>
                      <Input
                        type="password"
                        placeholder={t.settings.alphaVantagePlaceholder}
                        {...field}
                      />
                    </FormControl>
                    <FormDescription>
                      {t.settings.alphaVantageDesc}
                      <ApiKeyHelpLink field="alpha_vantage_api_key" />
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* News & Social Data APIs Section */}
            <DataSourceKeyFields control={form.control} />

            {/* LLM Providers Section */}
            <div className="space-y-4 border-t pt-4">
              <h3 className="text-lg font-semibold text-muted-foreground">
                {t.settings.llmProviders}
              </h3>

              {/* OpenAI API Key */}
              <FormField
                control={form.control}
                name="openai_api_key"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>OpenAI API Key</FormLabel>
                    <FormControl>
                      <Input type="password" placeholder="sk-..." {...field} />
                    </FormControl>
                    <FormDescription>
                      {t.settings.openaiDesc}
                      <ApiKeyHelpLink field="openai_api_key" />
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="anthropic_api_key"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Anthropic API Key</FormLabel>
                    <FormControl>
                      <Input type="password" placeholder="sk-..." {...field} />
                    </FormControl>
                    <FormDescription>
                      {t.settings.anthropicDesc}
                      <ApiKeyHelpLink field="anthropic_api_key" />
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Google API Key */}
              <FormField
                control={form.control}
                name="google_api_key"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Google API Key</FormLabel>
                    <FormControl>
                      <Input type="password" placeholder="..." {...field} />
                    </FormControl>
                    <FormDescription>
                      {t.settings.googleDesc}
                      <ApiKeyHelpLink field="google_api_key" />
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Grok API Key */}
              <FormField
                control={form.control}
                name="grok_api_key"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Grok (xAI) API Key</FormLabel>
                    <FormControl>
                      <Input type="password" placeholder="xai-..." {...field} />
                    </FormControl>
                    <FormDescription>
                      {t.settings.grokDesc}
                      <ApiKeyHelpLink field="grok_api_key" />
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* DeepSeek API Key */}
              <FormField
                control={form.control}
                name="deepseek_api_key"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>DeepSeek API Key</FormLabel>
                    <FormControl>
                      <Input type="password" placeholder="sk-..." {...field} />
                    </FormControl>
                    <FormDescription>
                      {t.settings.deepseekDesc}
                      <ApiKeyHelpLink field="deepseek_api_key" />
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Qwen API Key */}
              <FormField
                control={form.control}
                name="qwen_api_key"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Qwen (Alibaba) API Key</FormLabel>
                    <FormControl>
                      <Input type="password" placeholder="sk-..." {...field} />
                    </FormControl>
                    <FormDescription>
                      {t.settings.qwenDesc}
                      <ApiKeyHelpLink field="qwen_api_key" />
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Trading-R1 (Tauric) API Key */}
              <FormField
                control={form.control}
                name="tauric_api_key"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Trading-R1 (Tauric) API Key</FormLabel>
                    <FormControl>
                      <Input type="password" placeholder="sk-..." {...field} />
                    </FormControl>
                    <FormDescription>
                      {t.settings.tauricDesc}
                      <ApiKeyHelpLink field="tauric_api_key" />
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Custom Endpoint Section */}
            <div className="space-y-4 border-t pt-4">
              <h3 className="text-lg font-semibold text-muted-foreground">
                {t.settings.customEndpoint}
              </h3>

              {/* Custom Base URL */}
              <FormField
                control={form.control}
                name="custom_base_url"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t.settings.customBaseUrl}</FormLabel>
                    <FormControl>
                      <Input
                        type="text"
                        placeholder="https://your-custom-endpoint.com/v1"
                        {...field}
                      />
                    </FormControl>
                    <FormDescription>
                      {t.settings.customBaseUrlDesc}
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Custom API Key */}
              <FormField
                control={form.control}
                name="custom_api_key"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t.settings.customApiKey}</FormLabel>
                    <FormControl>
                      <Input
                        type="password"
                        placeholder={t.settings.customApiKeyPlaceholder}
                        {...field}
                      />
                    </FormControl>
                    <FormDescription>
                      {t.settings.customApiKeyDesc}
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {saveSuccess && (
              <div className="flex items-center gap-2 bg-pale-green dark:bg-deep-green/40 border border-deep-green/30 dark:border-pale-green/30 rounded-lg p-3 text-deep-green dark:text-pale-green text-sm">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{t.settings.settingsSaved}</span>
              </div>
            )}

            <div className="flex gap-2 pt-4">
              <Button type="submit" className="flex-1" disabled={loading || validating}>
                {loading
                  ? t.settings.processing
                  : validating
                    ? t.settings.verifyingKeys
                    : t.settings.saveSettings}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={handleClear}
                className="flex-1"
              >
                {t.settings.clearSettings}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
