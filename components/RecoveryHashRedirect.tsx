"use client";
import { useEffect } from "react";

/** A password-reset email can land on any page with the one-time tokens after a "#". Browsers never send that part to the server,
 *  so this small check forwards it to the admin link handler (which is the only place that reads it). Does nothing on normal visits. */
export default function RecoveryHashRedirect() {
  useEffect(() => {
    const h = window.location.hash;
    if (!h || h.length < 10) return;
    if (/[#&]access_token=/.test(h) && /[#&]type=recovery/.test(h)) window.location.replace("/admin/auth/hash" + h);
    else if (/[#&]error_code=/.test(h)) window.location.replace("/admin/login?e=link");
  }, []);
  return null;
}
