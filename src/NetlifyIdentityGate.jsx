import { useState, useEffect } from "react";

export default function NetlifyIdentityGate({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const id = window.netlifyIdentity;
    if (!id) return;

    id.on("init", (u) => { setUser(u); setReady(true); });
    id.on("login", (u) => { setUser(u); id.close(); });
    id.on("logout", () => setUser(null));

    id.init(); // triggers 'init' with current user (or null)

    return () => {
      id.off("login");
      id.off("logout");
      id.off("init");
    };
  }, []);

  if (!ready) {
    return <div style={{background:"#020810",height:"100vh"}} />;
  }

  if (!user) {
    window.netlifyIdentity.open("login");
    return (
      <div style={{
        minHeight:"100vh", background:"#020810", display:"flex",
        alignItems:"center", justifyContent:"center",
        color:"#00C8FF", fontFamily:"monospace", fontSize:12
      }}>
        SIGN IN TO CONTINUE — ANVESHAN
      </div>
    );
  }

  return children({ logout: () => window.netlifyIdentity.logout() });
}
