import { LogOut, UserRound } from "lucide-react";

type HeaderProps = {
  title: string;
  name: string;
  onSignOut: () => void;
};

const Header = ({ title, name, onSignOut }: HeaderProps) => {
  return (
    <header className="flex items-center justify-between gap-4 border-b border-base-300 px-6 py-4">
      <h1 className="text-xl font-semibold">{title}</h1>

      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2" aria-label={`Signed in as ${name}`}>
          <UserRound size={20} aria-hidden="true" />
          <span className="max-w-40 truncate sm:max-w-none">{name}</span>
        </div>
        <button type="button" className="btn btn-ghost btn-sm" onClick={onSignOut}>
          <LogOut size={17} aria-hidden="true" />
          <span className="hidden sm:inline">Sign out</span>
        </button>
      </div>
    </header>
  );
};

export default Header;
