import { formatDistanceToNow } from 'date-fns';
import { FileText, Trash2 } from 'lucide-react';

const TaskCard = ({ task, isClientView = false, onSelect, isSelected = false, onDelete }) => {
  const {
    id,
    title,
    description,
    priority,
    batchName,
    attachments,
    createdAt,
    employeeName,
  } = task;

  const getPriorityClass = () => {
    switch (priority?.toLowerCase()) {
      case 'high':
        return 'bg-red-100 text-red-800 border-red-300';
      case 'medium':
        return 'bg-yellow-100 text-yellow-800 border-yellow-300';
      case 'low':
        return 'bg-green-100 text-green-800 border-green-300';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-300';
    }
  };
  

  const handleDelete = () => {
  if (onDelete) onDelete(id); // Let parent handle the delete and UI update
};


  return (
    <div className={`border rounded-lg p-4 shadow-sm hover:shadow-md transition-all duration-200 ${isSelected ? 'ring-2 ring-blue-400' : ''}`}>
      <div className="flex justify-between items-start mb-2">
        <h3 className="text-lg font-semibold text-gray-800">{title}</h3>
        <div className={`text-xs font-medium px-2 py-1 rounded border ${getPriorityClass()}`}>
          Priority: {priority}
        </div>
      </div>

      <p className="text-sm text-gray-700 mb-4 line-clamp-2">{description}</p>

      {isClientView && employeeName && (
        <p className="text-xs text-gray-600 mb-2">

          Assigned to: <span className="font-medium text-gray-800">{employeeName}</span>
        </p>
      )}

      <p className="text-xs text-gray-500 mb-2">Batch: {batchName}</p>
  <p className="text-xs text-gray-400 mb-4">
    {createdAt
      ? (task.submittedAt
          ? formatDistanceToNow(new Date(task.submittedAt), { addSuffix: true })
          : 'just now')
      : ''}
  </p>

      {attachments?.length > 0 && (
        <div className="flex flex-wrap gap-2 mt-2">
          {attachments.map((url, index) => (
            <a
              key={index}
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center px-3 py-1 bg-blue-50 border border-blue-300 text-blue-700 text-xs rounded hover:bg-blue-100 transition"
            >
              <FileText className="w-4 h-4 mr-1" />
              View File {index + 1}
            </a>
          ))}
        </div>
      )}

      <div className="mt-4 flex justify-between items-center">
        <button
          onClick={() => onSelect && onSelect(task)}
          className="text-xs text-blue-600 hover:underline"
        >
          {isSelected ? 'Unselect' : 'Select'}
        </button>

        {isClientView && (
          <button
            onClick={handleDelete}
            className="flex items-center text-xs text-red-500 hover:text-red-700"
          >
            <Trash2 className="w-4 h-4 mr-1" />
            Delete
          </button>
        )}
      </div>
    </div>
  );
};

export default TaskCard;
