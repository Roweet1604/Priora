import { addDoc, collection, deleteDoc, doc, getDocs, query, where } from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from "firebase/storage";
import { ClipboardList, Eye, LogOut, Plus, Send, Trash2, Users } from 'lucide-react';
import { useEffect, useState } from 'react';
import Swal from 'sweetalert2';
import { db, storage } from '../config/firebase';
import { useAuth } from '../context/AuthContext';
import { createEmployee, logoutUser } from '../services/authService';
import TaskCard from './TaskCard';





const ClientDashboard = () => {
  const { currentUser, companyId } = useAuth();
  const [activeTab, setActiveTab] = useState('employees');
  const [employees, setEmployees] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [title, setTitle] = useState("");
const [description, setDescription] = useState("");
const [assignedTo, setAssignedTo] = useState("");
const [file, setFile] = useState(null);


  // Employee form state
  const [employeeForm, setEmployeeForm] = useState({
    name: '',
    email: '',
    password: ''
  });

  // Task form state
  const [taskForm, setTaskForm] = useState({
    title: '',
    description: '',
    batchName: '',
    priority: 'medium',
    employeeId: '',
    attachments: []
  });

useEffect(() => {
  if (!companyId) return;
  loadEmployees();
  loadTasks();
  // No listener to clean up, so no return needed
}, [companyId]);




  const loadEmployees = async () => {
    if (!companyId) return;
    
    try {
      const q = query(
        collection(db, "users"), 
        where("companyId", "==", companyId),
        where("role", "==", "employee")
      );
      const querySnapshot = await getDocs(q);
      const employeeList = querySnapshot.docs.map(doc => {
  const data = doc.data();
  return {
    id: doc.id,
    ...data,
    createdAt: data.createdAt?.toDate?.() || null,
  };
});

      setEmployees(employeeList);
    } catch (error) {
      console.error("Error loading employees:", error);
    }
  };

  const loadTasks = async () => {
  if (!companyId) return;

  try {
    const q = query(collection(db, "tasks"), where("companyId", "==", companyId));
    const querySnapshot = await getDocs(q);
    const taskDocs = querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));

    // Fetch all employees to get their names
    const empQuery = query(
      collection(db, "users"),
      where("companyId", "==", companyId),
      where("role", "==", "employee")
    );
    const empSnapshot = await getDocs(empQuery);
    const empMap = {};
    empSnapshot.forEach(doc => {
      empMap[doc.id] = doc.data().name;
    });

    // Add employee name to each task
    const enrichedTasks = taskDocs.map(task => ({
      ...task,
      employeeName: empMap[task.assignedTo] || 'Unknown'
    }));

    setTasks(enrichedTasks);
  } catch (error) {
    console.error("Error loading tasks:", error);
  }
};


  const handleCreateEmployee = async (e) => {
    e.preventDefault();
    
    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(employeeForm.email)) {
      alert('Please enter a valid email address');
      return;
    }
    
    // Check if email is already used by existing employees
    const existingEmployee = employees.find(emp => emp.email.toLowerCase() === employeeForm.email.toLowerCase());
    if (existingEmployee) {
      alert('An employee with this email already exists in your company');
      return;
    }
    
    setLoading(true);

    try {
      await createEmployee(employeeForm, companyId, currentUser.email, employeeForm.clientPassword);
      setEmployeeForm({ name: '', email: '', password: '' });
  Swal.fire({
  toast: true,
  position: 'top-end',
  icon: 'success',
  title: 'Member Added successfully!',
  showConfirmButton: false,
  timer: 3000,
  timerProgressBar: true,
  background: '#f0fdf4',
  color: '#065f46'
});

      await loadEmployees();
      
      // Add a small delay to ensure auth state is restored
      setTimeout(() => {
        loadEmployees();
      }, 1000);
      
    } catch (error) {
      console.error('Error creating employee:', error);

    } finally {
      setLoading(false);
    }
  };

  const handleDeleteEmployee = async (employeeId, employeeName) => {
  const result = await Swal.fire({
    title: `Delete "${employeeName}"?`,
    text: "This action cannot be undone.",
    icon: 'warning',
    showCancelButton: true,
    confirmButtonColor: '#d33',
    cancelButtonColor: '#3085d6',
    confirmButtonText: 'Yes, delete',
    cancelButtonText: 'Cancel',
  });

  if (!result.isConfirmed) return;

  try {
    // your deletion logic
    await deleteEmployee(employeeId);

    Swal.fire({
      toast: true,
      position: 'top-end',
      icon: 'success',
      title: `Deleted "${employeeName}" successfully!`,
      showConfirmButton: false,
      timer: 3000,
      timerProgressBar: true,
      background: '#f0fdf4',
      color: '#065f46',
    });

    // Optionally reload employees
    await loadEmployees();

  } catch (error) {
    Swal.fire({
      toast: true,
      position: 'top-end',
      icon: 'error',
      title: 'Deletion failed',
      text: error.message,
      showConfirmButton: false,
      timer: 3000,
      timerProgressBar: true,
      background: '#fef2f2',
      color: '#991b1b',
    });
  };


    setLoading(true);
    try {
      // Delete employee document from Firestore
      await deleteDoc(doc(db, "users", employeeId));
      
      // Reload employees list and check limits
      loadEmployees();
      Swal.fire({
  toast: true,
  position: 'top-end',
  icon: 'success',
  title: 'Member deleted successfully!',
  showConfirmButton: false,
  timer: 3000,
  timerProgressBar: true,
  background: '#f0fdf4',
  color: '#065f46'
});

    } catch (error) {
      Swal.fire({
  toast: true,
  position: 'top-end',
  icon: 'error',
  title: 'Error deleting employee',
  text: error.message,
  showConfirmButton: false,
  timer: 3000,
  timerProgressBar: true,
  background: '#fef2f2',
  color: '#991b1b'
});
    } finally {
      setLoading(false);
    }
  };

const handleAssignTask = async (e) => {
  e.preventDefault();
  if (
    !taskForm.title ||
    !taskForm.description ||
    !taskForm.batchName ||
    !taskForm.priority ||
    !taskForm.employeeId
  ) {
     Swal.fire({
  toast: true,
  position: 'top-end',
  icon: 'warning',
  title: 'Missing Fields',
  text: 'Please fill all fields and upload at least one file.',
  showConfirmButton: false,
  timer: 2500,
  timerProgressBar: true,
  background: '#fff7ed',
  color: '#92400e'
});
   

    return;
  }

  try {
    const fileURLs = [];

    for (const file of taskForm.attachments) {
      const storageRef = ref(storage, `task_files/${file.name}`);
      await uploadBytes(storageRef, file);
      const downloadURL = await getDownloadURL(storageRef);
      fileURLs.push({
        name: file.name,
        url: downloadURL,
      });
    }

    // ✅ This is the only new code to add
    await addDoc(collection(db, 'tasks'), {
      title: taskForm.title,
      description: taskForm.description,
      batchName: taskForm.batchName,
      priority: taskForm.priority,
      ...(fileURLs.length > 0 && { attachments: fileURLs }),
      assignedTo: taskForm.employeeId, // make sure this is the UID
      status: 'pending',
      companyId,
      createdAt: new Date().toISOString(),
      createdBy: currentUser.uid
    });

Swal.fire({
  toast: true,
  position: 'top-end',
  icon: 'success',
  title: 'Task assigned successfully!',
  showConfirmButton: false,
  timer: 3000,
  timerProgressBar: true,
  background: '#f0fdf4',
  color: '#065f46'
});




    await loadTasks();

    setTaskForm({
      title: '',
      description: '',
      batchName: '',
      priority: '',
      employeeId: '',
      attachments: [],
    });
  } catch (error) {
    console.error('Error assigning task:', error);
    Swal.fire({
  toast: true,
  position: 'top-end',
  icon: 'error',
  title: 'Something went wrong',
  text: 'Failed to assign task. Please try again.',
  showConfirmButton: false,
  timer: 3000,
  timerProgressBar: true,
  background: '#fef2f2',
  color: '#991b1b'
});

  }
};



  const handleLogout = async () => {
    try {
      await logoutUser();
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  const tabs = [
    { id: 'employees', label: 'Manage Members', icon: Users },
    { id: 'assign', label: 'Assign Tasks', icon: ClipboardList },
    { id: 'tasks', label: 'View Tasks', icon: Eye }
  ];

const handleDeleteTask = async (taskId) => {
  const result = await Swal.fire({
    title: 'Delete Task?',
    text: 'This cannot be undone.',
    icon: 'warning',
    width: '320px',
    padding: '1.5em',
    showCancelButton: true,
    confirmButtonColor: '#d33',
    cancelButtonColor: '#aaa',
    confirmButtonText: 'Delete',
    cancelButtonText: 'Cancel',
    customClass: {
      popup: 'rounded-lg shadow-md text-sm',
      title: 'text-base font-semibold',
      htmlContainer: 'text-gray-600',
      confirmButton: 'px-4 py-2',
      cancelButton: 'px-4 py-2'
    }
  });

  if (!result.isConfirmed) {return;

  // proceed with deletion
};


  try {
    await deleteDoc(doc(db, "tasks", taskId));

    // Remove deleted task from local state
    setTasks((prevTasks) => prevTasks.filter((task) => task.id !== taskId));
  } catch (error) {
    console.error("Error deleting task:", error);
    Swal.fire({
  toast: true,
  position: 'top-end',
  icon: 'error',
  title: 'Error deleting task',
  text: error.message,
  showConfirmButton: false,
  timer: 3000,
  timerProgressBar: true,
  background: '#fef2f2',
  color: '#991b1b'
});
  }
};



  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <h1 className="text-2xl font-bold text-gray-900">Chief Dashboard</h1>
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

      {/* Navigation Tabs */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav className="flex space-x-8">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                    activeTab === tab.id
                      ? 'border-blue-500 text-blue-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  <div className="flex items-center">
                    <Icon className="w-5 h-5 mr-2" />
                    {tab.label}
                  </div>
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Add Employee Tab */}
        {activeTab === 'employees' && (
          <div className="space-y-8">
            <div className="bg-white rounded-lg shadow-sm p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-6">Add New Member</h2>
              <form onSubmit={handleCreateEmployee} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Full Name
                    </label>
                    <input
                      type="text"
                      value={employeeForm.name}
                      onChange={(e) => setEmployeeForm({...employeeForm, name: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Email Address
                    </label>
                    <input
                      type="email"
                      value={employeeForm.email}
                      onChange={(e) => setEmployeeForm({...employeeForm, email: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      required
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Password
                  </label>
                  <input
                    type="password"
                    value={employeeForm.password}
                    onChange={(e) => setEmployeeForm({...employeeForm, password: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex items-center px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors disabled:opacity-50"
                >
                  <Plus className="w-5 h-5 mr-2" />
                  {loading ? 'Creating...' : 'Create Member'}
                </button>
              </form>
            </div>

            {/* Employee List */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-900">Current Members</h3>
                <div className="text-sm text-gray-600 bg-gray-100 px-3 py-1 rounded-full">
                  {employees.length} Member
                </div>
              </div>
              
              {employees.length === 0 ? (
                <div className="text-center py-8">
                  <Users className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-500">No Member added yet</p>
                  <p className="text-sm text-gray-400">Add your first Member to get started</p>
                </div>
              ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {employees.map((employee) => (
                  <div key={employee.id} className="border border-gray-200 rounded-lg p-4 hover:shadow-sm transition-shadow">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1">
                        <h4 className="font-medium text-gray-900">{employee.name}</h4>
                        <p className="text-sm text-gray-600">{employee.email}</p>
                      </div>
                      <button
                        onClick={() => handleDeleteEmployee(employee.id, employee.name)}
                        disabled={loading}
                        className="text-red-500 hover:text-red-700 p-1 rounded-full hover:bg-red-50 transition-colors disabled:opacity-50"
                        title="Delete Member"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="text-xs text-gray-500 space-y-1">
                              <p>Created: {employee.createdAt?.toDate?.().toLocaleDateString?.() || 'N/A'}</p>
                      <div className="flex items-center">
                        <div className="w-2 h-2 bg-green-400 rounded-full mr-2"></div>
                        <span>Active</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              )}
            </div>
          </div>
        )}

        {/* Assign Task Tab */}
        {activeTab === 'assign' && (
          <div className="bg-white rounded-lg shadow-sm p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-6">Assign New Task</h2>
            
            {employees.length === 0 ? (
              <div className="text-center py-12">
                <Users className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No Member Available</h3>
                <p className="text-gray-600 mb-6">You need to add Members before you can assign tasks.</p>
                <button
                  onClick={() => setActiveTab('employees')}
                  className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Add Members
                </button>
              </div>
            ) : (
            <form onSubmit={handleAssignTask} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Task Title
                  </label>
                  <input
                    type="text"
                    value={taskForm.title}
                    onChange={(e) => setTaskForm({...taskForm, title: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Batch Name
                  </label>
                  <input
                    type="text"
                    value={taskForm.batchName}
                    onChange={(e) => setTaskForm({...taskForm, batchName: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Description
                </label>
                <textarea
                  value={taskForm.description}
                  onChange={(e) => setTaskForm({...taskForm, description: e.target.value})}
                  rows={4}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Priority
                  </label>
                  <select
                    value={taskForm.priority}
                    onChange={(e) => setTaskForm({...taskForm, priority: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Assign to Member
                  </label>
                  <select
                    value={taskForm.employeeId}
                    onChange={(e) => setTaskForm({...taskForm, employeeId: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  >
                    <option value="">Select Member</option>
                    {employees.map((employee) => (
                      <option key={employee.id} value={employee.id}>
                        {employee.name} ({employee.email})
                      </option>
                    ))}
                  </select>
                  <p className="text-xs text-gray-500 mt-1">
                    {employees.length} employee{employees.length !== 1 ? 's' : ''} available
                  </p>
                </div>
              </div>

              {/* <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Attachments
                </label>
                <UploadComponent
                  onFilesChange={(files) => setTaskForm({...taskForm, attachments: files})}
                  multiple={true}
                />
              </div> */}

              <button
                type="submit"
                disabled={loading}
                className="flex items-center px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors disabled:opacity-50"
              >
                <Send className="w-5 h-5 mr-2" />
                {loading ? 'Assigning...' : 'Assign Task'}
              </button>
            </form>
            )}
          </div>
        )}

        {/* View Tasks Tab */}
        { activeTab === 'tasks' && (
          <div className="space-y-6">
            <div className="bg-white rounded-lg shadow-sm p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-semibold text-gray-900">All Tasks</h2>
                <div className="text-sm text-gray-600 bg-gray-100 px-3 py-1 rounded-full">
                  {tasks.length} task{tasks.length !== 1 ? 's' : ''} total
                </div>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
{tasks
  .filter(task => task.status !== 'completed')
  .map((task) => (
    <TaskCard 
      key={task.id} 
      task={task} 
      isClientView={true}
      onDelete={() => handleDeleteTask(task.id)} // ✅ pass delete callback
    />
  ))
}

              </div>
              {tasks.length === 0 && (
                <div className="text-center py-12">
                  <ClipboardList className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No Tasks Yet</h3>
                  <p className="text-gray-600 mb-6">Start by assigning tasks to your employees.</p>
                  <button
                    onClick={() => setActiveTab('assign')}
                    className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    <Send className="w-4 h-4 mr-2" />
                    Assign First Task
                  </button>
                </div>
              )}
            </div>
            {/* ✅ Completed Tasks Section */}
            <div className="bg-white rounded-lg shadow-sm p-6">
  <h2 className="text-xl font-semibold text-gray-900 mb-6">Completed Tasks</h2>
  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
    {tasks.filter(task => task.status === 'completed').map(task => (
      <div key={task.id} className="border rounded-lg p-4 bg-green-50 shadow">
        <h3 className="text-lg font-bold text-green-800">{task.title}</h3>

        <p className="text-sm text-gray-700 mt-1">
          Assigned to: <span className="font-medium">{task.employeeName || 'Unknown'}</span>
        </p>
        <p className="text-sm text-gray-600 mt-1">Description: {task.description}</p>
        {task.submissionText && (
  <p className="text-sm text-gray-600 mt-1">
    <span className="font-medium">Member Description:</span> {task.submissionText}
  </p>
)}

        {task.submittedFileUrl && (
          <a
            href={task.submittedFileUrl}

            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-600 underline mt-2 block"
          >
            📎 Click to view submitted media
          </a>
    )}





                    {/* ✅ Submission Note */}
                    {task.submissionNote && (
                      <p className="mt-2 text-sm italic text-gray-600">
                        ✏️ Note: {task.submissionNote}
                      </p>
                    )}
                    <button
                      onClick={() => handleDeleteTask(task.id)}
                      className="mt-3 flex items-center text-red-600 hover:text-red-800 text-xs font-medium"
                      title="Delete Task"
                    >
                      <Trash2 className="w-4 h-4 mr-1" />
                      Delete
                    </button>
                    <div className="mt-2 inline-block bg-green-100 text-green-700 text-xs font-semibold px-2 py-1 rounded-full">
                      ✅ Completed
                    </div>
                  </div>
                ))}
              </div>
              {tasks.filter(task => task.status === 'completed').length === 0 && (
                <p className="text-sm text-gray-500 mt-4">No completed tasks yet.</p>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default ClientDashboard;