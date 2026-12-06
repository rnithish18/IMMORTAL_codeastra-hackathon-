import { Command } from 'cmdk';
import {
  CheckSquare,
  ClipboardList,
  Copy,
  Download,
  FileCheck2,
  HelpCircle,
  MessageSquareMore,
  Moon,
  Printer,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Sun,
} from 'lucide-react';
import { useEffect } from 'react';
import { SAMPLE_REQUESTS } from '../../engine/samples';

interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  hasAnalysis: boolean;
  theme: 'light' | 'dark';
  skipRevealAnimation: boolean;
  onToggleTheme: () => void;
  onToggleSkipAnimation: () => void;
  onLoadSample: (text: string, title: string) => void;
  onSwitchTab: (
    tab: 'review' | 'requirements' | 'brief' | 'checklist' | 'questions' | 'confirmation',
  ) => void;
  onRerun: () => void;
  onCopyAll: () => void;
  onExportMd: () => void;
  onExportTxt: () => void;
  onPrint: () => void;
  onClear: () => void;
  onOpenShortcuts: () => void;
  onToggleViewMode?: () => void;
  viewMode?: 'wrote' | 'settled';
}

export function CommandPalette({
  open,
  onOpenChange,
  hasAnalysis,
  theme,
  skipRevealAnimation,
  onToggleTheme,
  onToggleSkipAnimation,
  onLoadSample,
  onSwitchTab,
  onRerun,
  onCopyAll,
  onExportMd,
  onExportTxt,
  onPrint,
  onClear,
  onOpenShortcuts,
  onToggleViewMode,
  viewMode = 'wrote',
}: CommandPaletteProps) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && open) {
        onOpenChange(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onOpenChange]);

  if (!open) return null;

  const runAndClose = (fn: () => void) => {
    onOpenChange(false);
    fn();
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-start justify-center bg-black/50 pt-20 p-4 backdrop-blur-sm"
      onClick={() => onOpenChange(false)}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Command palette"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg overflow-hidden rounded-2xl border border-desk-border bg-desk-surface desk-shadow"
      >
        <Command className="w-full">
          <div className="border-b border-desk-border px-4 py-3">
            <Command.Input
              autoFocus
              placeholder="Type a command or sample name..."
              className="w-full bg-transparent text-sm text-desk-ink placeholder:text-desk-tertiary focus:outline-none"
            />
          </div>

          <Command.List className="max-h-80 overflow-y-auto p-2 text-sm">
            <Command.Empty className="py-6 text-center text-xs text-desk-tertiary">
              No matching commands found.
            </Command.Empty>

            {hasAnalysis && (
              <Command.Group heading="Workspace" className="px-2 py-1 text-[11px] font-semibold text-desk-tertiary">
                <Command.Item
                  onSelect={() => runAndClose(() => onSwitchTab('review'))}
                  className="mt-1 flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-xs text-desk-ink aria-selected:bg-brand-soft aria-selected:text-brand"
                >
                  <ClipboardList className="h-3.5 w-3.5" aria-hidden="true" />
                  Switch to Review tab
                </Command.Item>
                <Command.Item
                  onSelect={() => runAndClose(() => onSwitchTab('requirements'))}
                  className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-xs text-desk-ink aria-selected:bg-brand-soft aria-selected:text-brand"
                >
                  <FileCheck2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Switch to Requirements tab
                </Command.Item>
                <Command.Item
                  onSelect={() => runAndClose(() => onSwitchTab('brief'))}
                  className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-xs text-desk-ink aria-selected:bg-brand-soft aria-selected:text-brand"
                >
                  <FileCheck2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Switch to Brief tab
                </Command.Item>
                <Command.Item
                  onSelect={() => runAndClose(() => onSwitchTab('checklist'))}
                  className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-xs text-desk-ink aria-selected:bg-brand-soft aria-selected:text-brand"
                >
                  <CheckSquare className="h-3.5 w-3.5" aria-hidden="true" />
                  Switch to Checklist tab
                </Command.Item>
                <Command.Item
                  onSelect={() => runAndClose(() => onSwitchTab('questions'))}
                  className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-xs text-desk-ink aria-selected:bg-brand-soft aria-selected:text-brand"
                >
                  <MessageSquareMore className="h-3.5 w-3.5" aria-hidden="true" />
                  Switch to Questions tab
                </Command.Item>
                <Command.Item
                  onSelect={() => runAndClose(() => onSwitchTab('confirmation'))}
                  className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-xs text-desk-ink aria-selected:bg-brand-soft aria-selected:text-brand"
                >
                  <FileCheck2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Switch to Confirmation Sheet tab
                </Command.Item>
                {onToggleViewMode && (
                  <Command.Item
                    onSelect={() => runAndClose(onToggleViewMode)}
                    className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-xs text-desk-ink aria-selected:bg-brand-soft aria-selected:text-brand"
                  >
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    {viewMode === 'wrote'
                      ? "Show What's settled view (F)"
                      : 'Show What they wrote view (F)'}
                  </Command.Item>
                )}
                <Command.Item
                  onSelect={() => runAndClose(onRerun)}
                  className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-xs text-desk-ink aria-selected:bg-brand-soft aria-selected:text-brand"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  Re-run review
                </Command.Item>
                <Command.Item
                  onSelect={() => runAndClose(onCopyAll)}
                  className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-xs text-desk-ink aria-selected:bg-brand-soft aria-selected:text-brand"
                >
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  Copy all (Markdown)
                </Command.Item>
                <Command.Item
                  onSelect={() => runAndClose(onExportMd)}
                  className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-xs text-desk-ink aria-selected:bg-brand-soft aria-selected:text-brand"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  Export .md file
                </Command.Item>
                <Command.Item
                  onSelect={() => runAndClose(onExportTxt)}
                  className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-xs text-desk-ink aria-selected:bg-brand-soft aria-selected:text-brand"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  Export .txt file
                </Command.Item>
                <Command.Item
                  onSelect={() => runAndClose(onPrint)}
                  className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-xs text-desk-ink aria-selected:bg-brand-soft aria-selected:text-brand"
                >
                  <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                  Print / Save as PDF
                </Command.Item>
                <Command.Item
                  onSelect={() => runAndClose(onClear)}
                  className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-xs text-desk-ink aria-selected:bg-brand-soft aria-selected:text-brand"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Clear &amp; start over
                </Command.Item>
              </Command.Group>
            )}

            <Command.Group heading="Load Sample Request" className="px-2 py-1 text-[11px] font-semibold text-desk-tertiary">
              {SAMPLE_REQUESTS.map((s) => (
                <Command.Item
                  key={s.id}
                  onSelect={() => runAndClose(() => onLoadSample(s.text, s.title))}
                  className="mt-1 flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-xs text-desk-ink aria-selected:bg-brand-soft aria-selected:text-brand"
                >
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  {s.title}
                </Command.Item>
              ))}
            </Command.Group>

            <Command.Group heading="Preferences & Help" className="px-2 py-1 text-[11px] font-semibold text-desk-tertiary">
              <Command.Item
                onSelect={() => runAndClose(onToggleTheme)}
                className="mt-1 flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-xs text-desk-ink aria-selected:bg-brand-soft aria-selected:text-brand"
              >
                {theme === 'dark' ? (
                  <Sun className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                Switch to {theme === 'dark' ? 'light' : 'dark'} theme
              </Command.Item>
              <Command.Item
                onSelect={() => runAndClose(onToggleSkipAnimation)}
                className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-xs text-desk-ink aria-selected:bg-brand-soft aria-selected:text-brand"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                {skipRevealAnimation ? 'Enable reveal animation' : 'Skip reveal animation'}
              </Command.Item>
              <Command.Item
                onSelect={() => runAndClose(onOpenShortcuts)}
                className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-xs text-desk-ink aria-selected:bg-brand-soft aria-selected:text-brand"
              >
                <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
                Keyboard shortcuts (?)
              </Command.Item>
            </Command.Group>
          </Command.List>
        </Command>
      </div>
    </div>
  );
}
