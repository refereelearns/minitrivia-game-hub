import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { importDirectorRules, importDirectorSettings } from "@/lib/director.functions";
import { parseRuleImport } from "@/director/schemas";
import { parseSettingsImport } from "@/director/settings-import";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
export function RuleEditor({
  initialText,
  gameIds,
  kind = "rules",
}: {
  initialText: string;
  gameIds: string[];
  kind?: "rules" | "settings";
}) {
  const [text, setText] = useState(initialText);
  const [feedback, setFeedback] = useState("");
  const [checkedText, setCheckedText] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const queryClient = useQueryClient();
  const saveRules = useServerFn(importDirectorRules);
  const saveSettings = useServerFn(importDirectorSettings);
  const mutation = useMutation({
    mutationFn: async (input: { data: { text: string; confirmed: true } }) => {
      if (kind === "rules") await saveRules(input);
      else await saveSettings(input);
    },
    onSuccess: async () => {
      setFeedback(
        kind === "rules"
          ? "Saved as a new DRAFT version. Existing gameplay is unchanged."
          : "Draft policy saved. All activation flags remain disabled.",
      );
      setConfirmed(false);
      setCheckedText(null);
      await queryClient.invalidateQueries({ queryKey: ["director"] });
    },
    onError: () => setFeedback("Save failed. Revalidate your JSON and check administrator access."),
  });
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Paste JSON to create or edit a non-executable draft. Editing a rule creates a new immutable
        version. Validation checks structure only, not game rules.
      </p>
      <label className="block text-sm">
        {kind === "rules" ? "Rule draft JSON" : "Settings draft JSON"}
        <Textarea
          className="mt-2 min-h-72 font-mono text-xs"
          value={text}
          maxLength={65536}
          onChange={(event) => {
            setText(event.target.value);
            setCheckedText(null);
            setConfirmed(false);
            setFeedback("");
          }}
        />
      </label>
      <Button
        variant="outline"
        disabled={mutation.isPending}
        onClick={() => {
          try {
            if (kind === "rules") parseRuleImport(text, gameIds);
            else parseSettingsImport(text);
            setCheckedText(text);
            setFeedback(
              "Valid generic JSON structure. Game-specific validation is NOT_IMPLEMENTED.",
            );
          } catch (error) {
            setCheckedText(null);
            setFeedback(error instanceof Error ? error.message : "Invalid JSON.");
          }
        }}
      >
        Validate JSON
      </Button>
      {checkedText === text && (
        <label className="flex items-center gap-3 text-sm">
          <Checkbox checked={confirmed} onCheckedChange={(value) => setConfirmed(value === true)} />
          I confirm saving this non-executable draft.
        </label>
      )}
      <div>
        <Button
          disabled={mutation.isPending || checkedText !== text || !confirmed}
          onClick={() => mutation.mutate({ data: { text, confirmed: true } })}
        >
          {mutation.isPending
            ? "Saving…"
            : kind === "rules"
              ? "Save new draft version"
              : "Save draft settings"}
        </Button>
      </div>
      <p role="status" className="break-words text-sm">
        {feedback}
      </p>
    </div>
  );
}
