import { AppBar } from "@/components/AppBar";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { DeviceStatus } from "@/components/DeviceStatus";

export default function Home() {
  return (
    <main>
      <AppBar avatarKey="you" />
      <div className="stack" style={{ gap: 8 }}>
        <h1>Book It</h1>
        <p>Foundations are in. Starting a club and the real Home screen come next, in milestone 2.</p>
      </div>
      <Card className="stack">
        <span className="pill">This device</span>
        <DeviceStatus />
      </Card>
      <Button href="/kit" variant="secondary">See the components</Button>
    </main>
  );
}
