"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";

type Invitation = { slotNumber: number; inviteLink: string };

function InviteCard({ invitation }: { invitation: Invitation }) {
  const [qr, setQr] = useState("");
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    QRCode.toDataURL(invitation.inviteLink, { width: 220, margin: 1 }).then(setQr).catch(() => setQr(""));
  }, [invitation.inviteLink]);
  const copy = async () => {
    await navigator.clipboard.writeText(invitation.inviteLink);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };
  const share = async () => {
    if (navigator.share) {
      await navigator.share({ title: "Совпадение", text: "Присоединитесь к приватной комнате", url: invitation.inviteLink });
      return;
    }
    await copy();
  };
  return (
    <article className="invite-card">
      <div>
        <p className="eyebrow">Место {invitation.slotNumber}</p>
        <h3>Одноразовое приглашение</h3>
        <p className="tiny">Ссылка перестанет работать после присоединения участника.</p>
      </div>
      {qr && <img className="qr-code" src={qr} alt={`QR-код приглашения для места ${invitation.slotNumber}`} />}
      <div className="stack-row wrap">
        <button className="secondary-button" type="button" onClick={share}>Поделиться</button>
        <button className="ghost-button" type="button" onClick={copy}>{copied ? "Скопировано" : "Копировать ссылку"}</button>
      </div>
    </article>
  );
}

export function InvitationList({ invitations }: { invitations: Invitation[] }) {
  return <div className="invite-grid">{invitations.map((invitation) => <InviteCard invitation={invitation} key={invitation.slotNumber} />)}</div>;
}
