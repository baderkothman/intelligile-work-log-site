import { RestoreStashedPath } from '@/features/workspace/components/RestoreStashedPath';
import { WorkspaceApp } from '@/features/workspace/components/WorkspaceApp';

// The app lives in the layout so it stays mounted while the URL changes: workspace state, open toasts and the
// sidebar persist across pages. Pages under this group only validate the URL and render nothing themselves.
export default function WorkspaceLayout({ children }: { children: React.ReactNode }) {
  return <>{children}<WorkspaceApp />{process.env.INTELLIGILE_DESKTOP_BUILD === '1' && <RestoreStashedPath />}</>;
}
