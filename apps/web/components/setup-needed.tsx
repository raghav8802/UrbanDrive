export function SetupNeeded() {
  return (
    <main className="wrap narrow">
      <h1>One step left: connect a database</h1>
      <p>The website is deployed, but it has nowhere to save cars and bookings yet.</p>
      <ol>
        <li>In Vercel, open this project and go to <strong>Storage</strong>.</li>
        <li>Create a <strong>Neon Postgres</strong> database and connect it to this project.</li>
        <li>Open <strong>Deployments</strong> and redeploy the latest one.</li>
      </ol>
    </main>
  );
}
