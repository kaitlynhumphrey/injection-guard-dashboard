export function EventsError({ error }: { error: Error | null }) {
  return (
    <div role="alert" className="banner banner--error">
      <div className="banner__text">
        <strong>Couldn't load scan events.</strong> {error?.message}
      </div>
    </div>
  );
}
