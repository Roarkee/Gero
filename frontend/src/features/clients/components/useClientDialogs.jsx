import { useState } from "react";

import ClientFormModal from "./ClientFormModal";
import FollowUpModal from "./FollowUpModal";
import LogContactModal from "./LogContactModal";

// The dialogs a page opens for a client: log contact, follow-up, add or edit.
// `open("log", client)`, `open("followup", client)`, `open("edit", client)`, `open("new")`.
export function useClientDialogs({ onCreated } = {}) {
  // Type and client stay set while a dialog closes, so it doesn't change under its exit fade.
  const [state, setState] = useState({ type: null, client: null, open: false, kind: "call" });
  const open = (type, client = null, kind = "call") => setState({ type, client, open: true, kind });
  const close = () => setState((s) => ({ ...s, open: false }));
  const showing = (type) => state.open && state.type === type;

  const dialogs = (
    <>
      <LogContactModal open={showing("log")} onClose={close} client={state.client} kind={state.kind} />
      <FollowUpModal open={showing("followup")} onClose={close} client={state.client} />
      <ClientFormModal
        open={showing("edit") || showing("new")}
        onClose={close}
        client={state.type === "edit" ? state.client : null}
        onCreated={onCreated}
      />
    </>
  );

  return { open, dialogs };
}
