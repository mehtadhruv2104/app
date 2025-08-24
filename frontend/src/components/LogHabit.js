import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import axios from 'axios';
import { Button } from "./ui/button";
import { Label } from "./ui/label";
import { Textarea } from "./ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Badge } from "./ui/badge";
import { 
  ArrowLeft, 
  Camera, 
  Upload, 
  X, 
  Target,
  Heart,
  Dumbbell,
  Book,
  Droplets,
  Sun,
  Moon,
  Coffee,
  Apple,
  Smile,
  CheckCircle
} from 'lucide-react';
import { toast } from "sonner";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const LogHabit = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const fileInputRef = useRef(null);
  
  const [habit, setHabit] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [recentLogs, setRecentLogs] = useState([]);
  
  const [formData, setFormData] = useState({
    notes: '',
    photo_data: null
  });
  
  const [previewImage, setPreviewImage] = useState(null);

  const icons = {
    Target, Heart, Dumbbell, Book, Droplets, Sun, Moon, Coffee, Apple, Smile
  };

  useEffect(() => {
    fetchHabit();
    fetchRecentLogs();
  }, [id]);

  const fetchHabit = async () => {
    try {
      const response = await axios.get(`${API}/habits`);
      const habitData = response.data.find(h => h.id === id);
      if (habitData) {
        setHabit(habitData);
      } else {
        toast.error('Habit not found');
        navigate('/');
      }
    } catch (error) {
      toast.error('Failed to load habit');
      navigate('/');
    }
    setLoading(false);
  };

  const fetchRecentLogs = async () => {
    try {
      const response = await axios.get(`${API}/habits/${id}/logs`);
      setRecentLogs(response.data.slice(0, 5)); // Show last 5 logs
    } catch (error) {
      console.error('Failed to fetch recent logs:', error);
    }
  };

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) { // 5MB limit
        toast.error('Image size should be less than 5MB');
        return;
      }

      const reader = new FileReader();
      reader.onload = (e) => {
        const base64Data = e.target.result;
        setFormData({...formData, photo_data: base64Data});
        setPreviewImage(base64Data);
      };
      reader.readAsDataURL(file);
    }
  };

  const removeImage = () => {
    setFormData({...formData, photo_data: null});
    setPreviewImage(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      await axios.post(`${API}/habits/${id}/log`, formData);
      toast.success('Habit logged successfully! 🎉');
      navigate('/');
    } catch (error) {
      toast.error('Failed to log habit');
    }
    setSubmitting(false);
  };

  const getIconComponent = (iconName) => {
    return icons[iconName] || Target;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 flex items-center justify-center">
        <div className="animate-pulse text-slate-600">Loading habit...</div>
      </div>
    );
  }

  const IconComponent = getIconComponent(habit?.icon);
  const today = new Date().toLocaleDateString('en-US', { 
    weekday: 'long', 
    year: 'numeric', 
    month: 'long', 
    day: 'numeric' 
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex items-center space-x-4 mb-8">
          <Button
            variant="outline"
            onClick={() => navigate('/')}
            className="border-slate-200 text-slate-600 hover:bg-slate-50"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Dashboard
          </Button>
          <div>
            <h1 className="text-3xl font-bold text-slate-800">Log Habit</h1>
            <p className="text-slate-600">{today}</p>
          </div>
        </div>

        <div className="max-w-4xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Main Form */}
            <div className="lg:col-span-2">
              <Card className="shadow-soft">
                <CardHeader>
                  <CardTitle className="flex items-center space-x-3">
                    <div 
                      className="p-2 rounded-lg"
                      style={{ backgroundColor: `${habit?.color}20` }}
                    >
                      <IconComponent 
                        className="w-6 h-6" 
                        style={{ color: habit?.color }}
                      />
                    </div>
                    <div>
                      <span>{habit?.name}</span>
                      <Badge 
                        variant="secondary" 
                        className="ml-3 text-xs"
                      >
                        {habit?.target_frequency}x per day
                      </Badge>
                    </div>
                  </CardTitle>
                  {habit?.description && (
                    <p className="text-slate-600">{habit.description}</p>
                  )}
                </CardHeader>

                <CardContent>
                  <form onSubmit={handleSubmit} className="space-y-8">
                    {/* Photo Upload */}
                    <div className="space-y-4">
                      <Label className="text-sm font-medium text-slate-700">
                        Add Photo (Optional)
                      </Label>
                      
                      {!previewImage ? (
                        <div 
                          className="image-upload-area cursor-pointer"
                          onClick={() => fileInputRef.current?.click()}
                        >
                          <Camera className="w-12 h-12 text-slate-400 mx-auto mb-4" />
                          <p className="text-lg font-medium text-slate-600 mb-2">
                            Upload a photo
                          </p>
                          <p className="text-sm text-slate-500">
                            Click to browse or drag and drop an image
                          </p>
                          <p className="text-xs text-slate-400 mt-2">
                            Maximum file size: 5MB
                          </p>
                        </div>
                      ) : (
                        <div className="relative">
                          <img
                            src={previewImage}
                            alt="Habit log"
                            className="w-full h-64 object-cover rounded-xl border border-slate-200"
                          />
                          <Button
                            type="button"
                            variant="destructive"
                            size="sm"
                            onClick={removeImage}
                            className="absolute top-3 right-3"
                          >
                            <X className="w-4 h-4" />
                          </Button>
                        </div>
                      )}
                      
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleImageUpload}
                        className="hidden"
                      />
                      
                      {!previewImage && (
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => fileInputRef.current?.click()}
                          className="w-full border-slate-200 text-slate-600 hover:bg-slate-50"
                        >
                          <Upload className="w-4 h-4 mr-2" />
                          Choose Image
                        </Button>
                      )}
                    </div>

                    {/* Notes */}
                    <div className="space-y-2">
                      <Label htmlFor="notes" className="text-sm font-medium text-slate-700">
                        Notes (Optional)
                      </Label>
                      <Textarea
                        id="notes"
                        placeholder="How did it go? Any observations or thoughts..."
                        value={formData.notes}
                        onChange={(e) => setFormData({...formData, notes: e.target.value})}
                        className="min-h-[120px] border-slate-200 focus:border-blue-500"
                      />
                    </div>

                    {/* Submit Button */}
                    <div className="flex space-x-4 pt-6">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => navigate('/')}
                        className="flex-1 h-12 border-slate-200 text-slate-600 hover:bg-slate-50"
                      >
                        Cancel
                      </Button>
                      <Button
                        type="submit"
                        disabled={submitting}
                        className="flex-1 h-12 btn-success"
                      >
                        {submitting ? (
                          'Logging...'
                        ) : (
                          <>
                            <CheckCircle className="w-4 h-4 mr-2" />
                            Log Habit
                          </>
                        )}
                      </Button>
                    </div>
                  </form>
                </CardContent>
              </Card>
            </div>

            {/* Sidebar - Recent Logs */}
            <div className="space-y-6">
              <Card className="shadow-soft">
                <CardHeader>
                  <CardTitle className="text-lg">Recent Logs</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {recentLogs.length === 0 ? (
                    <div className="text-center py-8">
                      <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
                        <Camera className="w-8 h-8 text-slate-400" />
                      </div>
                      <p className="text-slate-500 text-sm">
                        No logs yet. This will be your first entry!
                      </p>
                    </div>
                  ) : (
                    recentLogs.map((log) => (
                      <div key={log.id} className="border-b border-slate-100 pb-4 last:border-b-0">
                        <div className="flex items-start space-x-3">
                          {log.photo_data ? (
                            <img
                              src={log.photo_data}
                              alt="Log"
                              className="w-12 h-12 object-cover rounded-lg"
                            />
                          ) : (
                            <div className="w-12 h-12 bg-slate-100 rounded-lg flex items-center justify-center">
                              <Camera className="w-6 h-6 text-slate-400" />
                            </div>
                          )}
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-slate-800">
                              {new Date(log.logged_at).toLocaleDateString()}
                            </p>
                            <p className="text-xs text-slate-500">
                              {new Date(log.logged_at).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit'
                              })}
                            </p>
                            {log.notes && (
                              <p className="text-sm text-slate-600 mt-1 truncate">
                                {log.notes}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>

              {/* Motivation Card */}
              <Card className="bg-gradient-to-br from-blue-500 to-purple-600 text-white shadow-soft">
                <CardContent className="p-6 text-center">
                  <div className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-4">
                    <CheckCircle className="w-6 h-6" />
                  </div>
                  <h3 className="font-semibold mb-2">You've got this!</h3>
                  <p className="text-sm opacity-90">
                    Every habit logged is a step towards a better you.
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LogHabit;