import { Pencil, Trash2 } from 'lucide-react';
import { useIsMobile } from '../../hooks/useMediaQuery';
import { Button } from '../ui/Button';

interface RowActionsProps {
  /** Used in accessible labels: "Edit Panadol". */
  name: string;
  onEdit?: () => void;
  onDelete?: () => void;
}

/** Edit/Delete for a row: icon buttons in tables, labelled buttons on phone cards. */
export function RowActions({ name, onEdit, onDelete }: RowActionsProps) {
  const isMobile = useIsMobile();
  if (!onEdit && !onDelete) return null;

  if (isMobile) {
    return (
      <>
        {onEdit && (
          <Button size="sm" icon={<Pencil />} onClick={onEdit} aria-label={`Edit ${name}`}>
            Edit
          </Button>
        )}
        {onDelete && (
          <Button size="sm" icon={<Trash2 />} onClick={onDelete} aria-label={`Delete ${name}`}>
            Delete
          </Button>
        )}
      </>
    );
  }

  return (
    <>
      {onEdit && (
        <Button variant="ghost" size="sm" iconOnly icon={<Pencil />} onClick={onEdit} aria-label={`Edit ${name}`} title="Edit" />
      )}
      {onDelete && (
        <Button variant="ghost" size="sm" iconOnly icon={<Trash2 />} onClick={onDelete} aria-label={`Delete ${name}`} title="Delete" />
      )}
    </>
  );
}
