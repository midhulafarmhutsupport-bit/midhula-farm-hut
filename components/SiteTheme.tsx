import { fontHref, themeCss, type Theme } from "@/lib/theme";

/** Applies the colours and fonts chosen in Admin → Theme, and the default light/dark mode when the visitor has not picked one. Adds nothing for the default theme. */
export default function SiteTheme({ theme }: { theme: Theme }) {
  const css = themeCss(theme), href = fontHref(theme);
  // Runs before the page paints, so there is no flash. A visitor's own choice (the sun/moon button) always wins.
  const boot = `try{var s=localStorage.getItem("mfh-theme"),m="${theme.mode}";if(s!=="light"&&s!=="dark"){s=m==="light"?"light":m==="auto"&&matchMedia("(prefers-color-scheme: light)").matches?"light":"dark"}document.documentElement.setAttribute("data-theme",s)}catch(e){}`;
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: boot }} />
      {css && <style dangerouslySetInnerHTML={{ __html: css }} />}
      {/* eslint-disable-next-line @next/next/no-page-custom-font */}
      {href && <link rel="stylesheet" href={href} />}
    </>
  );
}
