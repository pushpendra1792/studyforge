type ErrorStateProps = {
  message: string;
};

export function ErrorState({ message }: ErrorStateProps) {
  return (
    <div
      role="alert"
      className="rounded-xl border border-red-300 bg-red-50 p-6 text-red-900"
    >
      <h3 className="text-base font-semibold">Something went wrong</h3>
      <p className="mt-2 text-sm leading-6">{message}</p>
    </div>
  );
}
