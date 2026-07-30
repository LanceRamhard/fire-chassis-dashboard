/**
 * UserIdentity — "who are you" for a tool with no logins.
 *
 * Shows the current user in the header and prompts for a name on first visit.
 * The name is offered as a pick-list of the configured sales people (falling
 * back to typing one), stored per browser, and sent with every API call so
 * saved requests carry their creator.
 */
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { UserRound } from "lucide-react";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import type { DropdownOptions } from "@shared/schema";
import { SALES_PERSONS } from "@/lib/chassis-data";
import { useUserName, setUserName } from "@/lib/user";

// The sales-person dropdown doubles as the roster of people who use this tool,
// so the picker offers those names rather than a second list to maintain.
function useRoster(): string[] {
  const { data: rows = [] } = useQuery<DropdownOptions[]>({ queryKey: ["/api/dropdown-options"] });
  const configured = rows.find(r => r.fieldKey === "salesPersons")?.options as
    | { id: string; label: string }[] | undefined;
  return (configured ?? SALES_PERSONS).map(o => o.label);
}

function IdentityDialog({
  open, onOpenChange, dismissible,
}: { open: boolean; onOpenChange: (next: boolean) => void; dismissible: boolean }) {
  const roster = useRoster();
  const currentName = useUserName();
  const [draft, setDraft] = useState(currentName);

  // Reopening should start from whatever name is in effect now.
  useEffect(() => { if (open) setDraft(currentName); }, [open, currentName]);

  const commit = (name: string) => {
    if (!name.trim()) return;
    setUserName(name);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={next => { if (dismissible || next) onOpenChange(next); }}>
      <DialogContent
        style={{ background: "var(--vipr-surface-2)", border: "1px solid var(--vipr-border)", color: "var(--vipr-text)", maxWidth: "420px" }}
        // Without a name nothing is attributable, so the first prompt can't be
        // dismissed by clicking away, pressing Escape, or via the corner X
        // (the only direct-child button DialogContent renders).
        className={dismissible ? undefined : "[&>button:last-of-type]:hidden"}
        onInteractOutside={e => { if (!dismissible) e.preventDefault(); }}
        onEscapeKeyDown={e => { if (!dismissible) e.preventDefault(); }}
      >
        <DialogHeader>
          <DialogTitle style={{ color: "var(--vipr-text)", fontSize: "14px" }}>
            {dismissible ? "Switch user" : "Who's using this?"}
          </DialogTitle>
          <DialogDescription style={{ color: "var(--vipr-text-muted)", fontSize: "11px" }}>
            Your name is saved on this browser and labels the requests you create,
            so several people can work at once without mixing up whose is whose.
            No password needed.
          </DialogDescription>
        </DialogHeader>

        <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
          {roster.map(name => (
            <button
              key={name}
              onClick={() => commit(name)}
              className="vipr-btn-ghost"
              style={{
                justifyContent: "flex-start",
                padding: "7px 10px",
                fontSize: "12px",
                borderColor: name === currentName ? "var(--vipr-orange)" : "var(--vipr-border)",
                color: name === currentName ? "var(--vipr-orange)" : "var(--vipr-text)",
              }}
              data-testid={`button-identity-${name.toLowerCase().replace(/\s+/g, "-")}`}
            >
              <UserRound size={12} /> {name}
            </button>
          ))}
        </div>

        <div>
          <div className="vipr-field-label">Or type a name</div>
          <input
            className="vipr-input"
            value={draft}
            onChange={e => setDraft(e.target.value)}
            onKeyDown={e => { if (e.key === "Enter") commit(draft); }}
            placeholder="e.g. Joe Juhl"
            maxLength={60}
            data-testid="input-identity-name"
          />
        </div>

        <DialogFooter>
          {dismissible && (
            <button className="vipr-btn-ghost" onClick={() => onOpenChange(false)}>
              Cancel
            </button>
          )}
          <button
            className="vipr-btn-primary"
            disabled={!draft.trim()}
            onClick={() => commit(draft)}
            data-testid="button-identity-save"
          >
            Continue
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default function UserIdentity() {
  const userName = useUserName();
  const [switching, setSwitching] = useState(false);

  // No name yet → prompt immediately, and don't let it be dismissed.
  const promptingFirstTime = !userName;

  return (
    <>
      <button
        onClick={() => setSwitching(true)}
        title={userName ? `Signed in as ${userName} — click to switch` : "Set your name"}
        className="no-print flex items-center gap-1.5 px-2 py-1 rounded transition-all"
        style={{
          background: "var(--vipr-surface-2)",
          border: "1px solid var(--vipr-border)",
          color: "var(--vipr-text-muted)",
          fontSize: "10px",
          fontWeight: 600,
          maxWidth: "150px",
        }}
        onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.color = "var(--vipr-orange)"; (e.currentTarget as HTMLButtonElement).style.borderColor = "var(--vipr-orange)"; }}
        onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.color = "var(--vipr-text-muted)"; (e.currentTarget as HTMLButtonElement).style.borderColor = "var(--vipr-border)"; }}
        data-testid="button-current-user"
      >
        <UserRound size={12} style={{ flexShrink: 0 }} />
        <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          {userName || "Set your name"}
        </span>
      </button>

      <IdentityDialog
        open={promptingFirstTime || switching}
        onOpenChange={setSwitching}
        dismissible={!promptingFirstTime}
      />
    </>
  );
}
