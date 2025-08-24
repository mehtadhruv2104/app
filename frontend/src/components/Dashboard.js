import React, { useState, useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../App';
import axios from 'axios';
import { Button } from "./ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card";
import { Badge } from "./ui/badge";
import { Progress } from "./ui/progress";
import { 
  Plus, 
  Target, 
  Flame, 
  Calendar, 
  Camera, 
  Edit, 
  Trash2,
  LogOut,
  TrendingUp,
  CheckCircle,
  User
} from 'lucide-react';
import { toast } from "sonner";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Dashboard = () => {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const response = await axios.get(`${API}/dashboard`);
      setDashboardData(response.data);
    } catch (error) {
      toast.error('Failed to load dashboard data');
      console.error('Dashboard error:', error);
    }
    setLoading(false);
  };

  const deleteHabit = async (habitId) => {
    if (!window.confirm('Are you sure you want to delete this habit?')) return;
    
    try {
      await axios.delete(`${API}/habits/${habitId}`);
      toast.success('Habit deleted successfully');
      fetchDashboardData();
    } catch (error) {
      toast.error('Failed to delete habit');
    }
  };

  const getIconComponent = (iconName) => {
    const icons = {
      Target,
      Flame,
      Calendar,
      Camera,
      CheckCircle,
      TrendingUp
    };
    const Icon = icons[iconName] || Target;
    return <Icon className="w-6 h-6" />;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
        <div className="container mx-auto px-4 py-8">
          <div className="animate-pulse space-y-6">
            <div className="h-8 bg-slate-200 rounded w-64"></div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="h-32 bg-slate-200 rounded-xl"></div>
              ))}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="h-48 bg-slate-200 rounded-xl"></div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      {/* Header */}
      <div className="bg-white/80 backdrop-blur-sm border-b border-slate-200 sticky top-0 z-10">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-white rounded-lg shadow-sm">
                <img src="/coolpal-logo.png" alt="CoolPal" className="w-8 h-8" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gradient-red">CoolPal</h1>
                <p className="text-sm text-slate-500">Welcome back, {user?.name}!</p>
              </div>
            </div>
            
            <div className="flex items-center space-x-3">
              <Button
                onClick={() => navigate('/habit/new')}
                className="btn-primary"
              >
                <Plus className="w-4 h-4 mr-2" />
                Add Habit
              </Button>
              
              <Button
                variant="outline"
                onClick={logout}
                className="border-slate-200 text-slate-600 hover:bg-slate-50"
              >
                <LogOut className="w-4 h-4 mr-2" />
                Logout
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card className="stat-card">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-600">Active Streaks</p>
                  <p className="text-3xl font-bold text-emerald-600">
                    {dashboardData?.total_active_streaks || 0}
                  </p>
                </div>
                <div className="p-3 bg-emerald-100 rounded-xl">
                  <Flame className="w-8 h-8 text-emerald-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="stat-card">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-600">Total Streak Days</p>
                  <p className="text-3xl font-bold text-blue-600">
                    {dashboardData?.total_streak_days || 0}
                  </p>
                </div>
                <div className="p-3 bg-blue-100 rounded-xl">
                  <Calendar className="w-8 h-8 text-blue-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="stat-card">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-600">Completed Today</p>
                  <p className="text-3xl font-bold text-purple-600">
                    {dashboardData?.habits_completed_today || 0}
                  </p>
                </div>
                <div className="p-3 bg-purple-100 rounded-xl">
                  <CheckCircle className="w-8 h-8 text-purple-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Habits Grid */}
        {dashboardData?.habits?.length === 0 ? (
          <Card className="p-12 text-center">
            <div className="max-w-md mx-auto">
              <div className="p-4 bg-slate-100 rounded-full w-20 h-20 mx-auto mb-6 flex items-center justify-center">
                <Target className="w-10 h-10 text-slate-400" />
              </div>
              <h3 className="text-xl font-semibold text-slate-800 mb-3">No habits yet</h3>
              <p className="text-slate-600 mb-6">
                Start building better habits by creating your first habit tracker.
              </p>
              <Button
                onClick={() => navigate('/habit/new')}
                className="btn-primary"
              >
                <Plus className="w-4 h-4 mr-2" />
                Create Your First Habit
              </Button>
            </div>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {dashboardData?.habits?.map((item) => (
              <Card key={item.habit.id} className="habit-card">
                <CardHeader className="pb-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div 
                        className="p-2 rounded-lg"
                        style={{ backgroundColor: `${item.habit.color}20` }}
                      >
                        <div style={{ color: item.habit.color }}>
                          {getIconComponent(item.habit.icon)}
                        </div>
                      </div>
                      <div>
                        <CardTitle className="text-lg">{item.habit.name}</CardTitle>
                        {item.habit.description && (
                          <CardDescription className="text-sm">
                            {item.habit.description}
                          </CardDescription>
                        )}
                      </div>
                    </div>
                    
                    <div className="flex items-center space-x-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => navigate(`/habit/${item.habit.id}/edit`)}
                        className="text-slate-400 hover:text-slate-600"
                      >
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => deleteHabit(item.habit.id)}
                        className="text-slate-400 hover:text-red-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="space-y-4">
                  {/* Progress for today */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium text-slate-600">Today's Progress</span>
                      <span className="text-sm text-slate-500">
                        {item.logs_today}/{item.target_frequency}
                      </span>
                    </div>
                    <Progress 
                      value={(item.logs_today / item.target_frequency) * 100} 
                      className="h-2"
                    />
                  </div>

                  {/* Stats */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                      <div className="text-center">
                        <p className="text-lg font-bold text-orange-600">{item.current_streak}</p>
                        <p className="text-xs text-slate-500">Current</p>
                      </div>
                      <div className="text-center">
                        <p className="text-lg font-bold text-blue-600">{item.longest_streak}</p>
                        <p className="text-xs text-slate-500">Best</p>
                      </div>
                    </div>
                    
                    <Badge 
                      variant={item.completed_today ? "default" : "secondary"}
                      className={`${item.completed_today ? 'bg-emerald-500' : 'bg-slate-200 text-slate-600'}`}
                    >
                      {item.completed_today ? 'Complete' : 'Pending'}
                    </Badge>
                  </div>

                  {/* Action Button */}
                  <Button
                    onClick={() => navigate(`/habit/${item.habit.id}/log`)}
                    className="w-full"
                    variant={item.completed_today ? "outline" : "default"}
                  >
                    <Camera className="w-4 h-4 mr-2" />
                    {item.completed_today ? 'Log Again' : 'Log Habit'}
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;