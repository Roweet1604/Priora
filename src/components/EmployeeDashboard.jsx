import { collection, doc, getDocs, query, updateDoc, where } from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { CheckCircle, ClipboardList, LogOut, Upload } from 'lucide-react';
import { useEffect, useState } from 'react';
import Swal from 'sweetalert2';
import { db, storage } from '../config/firebase';
import { useAuth } from '../context/AuthContext';
import { logoutUser } from '../services/authService';
import TaskCard from './TaskCard';

const EmployeeDashboard = () => {
  const { currentUser } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [selectedTask, setSelectedTask] = useState(null);
  const [submissionFiles, setSubmissionFiles] = useState([]);
  const [submissionText, setSubmissionText] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadTasks();
  }, [currentUser]);

  const loadTasks = async () => {
    if (!currentUser) return;
    
    try {
      const q = query(collection(db, "tasks"), where("assignedTo", "==", currentUser.uid));
      const querySnapshot = await getDocs(q);
      const taskList = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setTasks(taskList.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)));
    } catch (error) {
      console.error("Error loading tasks:", error);
    }
  };

  const handleSubmitWork = async (taskId) => {
    setLoading(true);
    
    try {
      const submissionData = {
        submittedAt: new Date().toISOString(),
        status: 'completed'
      };

      // Handle file uploads
      if (submissionFiles.length > 0) {
        const uploadPromises = submissionFiles.map(async (file) => {
          const storageRef = ref(storage, `submissions/${taskId}/${Date.now()}_${file.name}`);
          await uploadBytes(storageRef, file);
          return await getDownloadURL(storageRef);
        });
        
        const uploadedUrls = await Promise.all(uploadPromises);
        submissionData.submissionFiles = uploadedUrls[0];
      }

      // Handle text submission
      if (submissionText.trim()) {
        submissionData.submissionText = submissionText;
      }

      // Update task in Firestore
      await updateDoc(doc(db, "tasks", taskId), submissionData);
      
      // Reset form and reload tasks
      setSubmissionFiles([]);
      setSubmissionText('');
      setSelectedTask(null);
      loadTasks();
      
      Swal.fire({
  title: 'Submit Work',
  text: "Work submitted successfully!",
  icon: 'info',
  confirmButtonColor: '#10b981',
});

    } catch (error) {
      Swal.fire({
  toast: true,
  position: 'top-end',
  icon: 'warning',
  text: "Error Submitting Work: " + error.message,
  showConfirmButton: false,
  timer: 2500,
  timerProgressBar: true,
  background: '#fff7ed',
  color: '#92400e'
});

    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await logoutUser();
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  const pendingTasks = tasks.filter(task => task.status === 'pending');
  const completedTasks = tasks.filter(task => task.status === 'completed');

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <h1 className="text-2xl font-bold text-gray-900"> Member Dashboard</h1>
            <button
              onClick={handleLogout}
              className="flex items-center px-4 py-2 text-gray-700 hover:text-red-600 transition-colors"
            >
              <LogOut className="w-5 h-5 mr-2" />
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Pending Tasks */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-lg shadow-sm p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-6 flex items-center">
                <ClipboardList className="w-6 h-6 mr-2 text-orange-500" />
                Pending Tasks ({pendingTasks.length})
              </h2>
              <div className="space-y-4">
                {pendingTasks.map((task) => (
                  <div key={task.id} className="relative">
                    <TaskCard 
                      task={task} 
                      isClientView={false}
                      onSelect={() => setSelectedTask(task)}
                      isSelected={selectedTask?.id === task.id}
                    />
                    {selectedTask?.id === task.id && (
                      <div className="mt-4 p-4 bg-gray-50 rounded-lg">
                        <h4 className="font-medium text-gray-900 mb-4">Submit Your Work</h4>
                        
                        <div className="space-y-4">
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                              Text Submission
                            </label>
                            <textarea
                              value={submissionText}
                              onChange={(e) => setSubmissionText(e.target.value)}
                              rows={4}
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                              placeholder="Describe your completed work or add notes..."
                            />
                          </div>
                          
                          {/* <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                              File Uploads
                            </label>
                            <UploadComponent
                              onFilesChange={setSubmissionFiles}
                              multiple={true}
                            />
                          </div> */}
                          
                          <div className="flex space-x-3">
                            <button
                              onClick={() => handleSubmitWork(task.id)}
                              disabled={loading || (!submissionText.trim() && submissionFiles.length === 0)}
                              className="flex items-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 focus:ring-2 focus:ring-green-500 focus:ring-offset-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              <Upload className="w-4 h-4 mr-2" />
                              {loading ? 'Submitting...' : 'Submit Work'}
                            </button>
                            <button
                              onClick={() => {
                                setSelectedTask(null);
                                setSubmissionText('');
                                setSubmissionFiles([]);
                              }}
                              className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
              {pendingTasks.length === 0 && (
                <p className="text-center text-gray-500 py-8">No pending tasks</p>
              )}
            </div>
          </div>

          {/* Completed Tasks Sidebar */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg shadow-sm p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                <CheckCircle className="w-5 h-5 mr-2 text-green-500" />
                Completed Tasks ({completedTasks.length})
              </h3>
              <div className="space-y-3">
                {completedTasks.map((task) => (
                  <div key={task.id} className="border border-gray-200 rounded-lg p-3">
                    <h4 className="font-medium text-gray-900 text-sm">{task.title}</h4>
                    <p className="text-xs text-gray-600 mt-1">
                      Batch: {task.batchName}
                    </p>
                    <p className="text-xs text-green-600 mt-1">
                      Completed: {new Date(task.submittedAt).toLocaleDateString()}
                    </p>
                  </div>
                ))}
              </div>
              {completedTasks.length === 0 && (
                <p className="text-sm text-gray-500 py-4">No completed tasks yet</p>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default EmployeeDashboard;