import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import axios from 'axios';
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Textarea } from "./ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Badge } from "./ui/badge";
import { 
  ArrowLeft, 
  Target, 
  Heart, 
  Dumbbell, 
  Book, 
  Droplets, 
  Sun, 
  Moon,
  Coffee,
  Apple,
  Smile
} from 'lucide-react';
import { toast } from "sonner";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const HabitForm = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEditing = Boolean(id);
  
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    color: '#3B82F6',
    icon: 'Target',
    target_frequency: 1
  });

  const colors = [
    { name: 'Blue', value: '#3B82F6', bg: 'bg-blue-500' },
    { name: 'Emerald', value: '#10B981', bg: 'bg-emerald-500' },
    { name: 'Purple', value: '#8B5CF6', bg: 'bg-purple-500' },
    { name: 'Orange', value: '#F59E0B', bg: 'bg-amber-500' },
    { name: 'Red', value: '#EF4444', bg: 'bg-red-500' },
    { name: 'Pink', value: '#EC4899', bg: 'bg-pink-500' },
    { name: 'Indigo', value: '#6366F1', bg: 'bg-indigo-500' },
    { name: 'Teal', value: '#14B8A6', bg: 'bg-teal-500' }
  ];

  const icons = [
    { name: 'Target', component: Target, label: 'General Goal' },
    { name: 'Heart', component: Heart, label: 'Health' },
    { name: 'Dumbbell', component: Dumbbell, label: 'Exercise' },
    { name: 'Book', component: Book, label: 'Learning' },
    { name: 'Droplets', component: Droplets, label: 'Water/Hydration' },
    { name: 'Sun', component: Sun, label: 'Morning Routine' },
    { name: 'Moon', component: Moon, label: 'Evening Routine' },
    { name: 'Coffee', component: Coffee, label: 'Break/Relax' },
    { name: 'Apple', component: Apple, label: 'Nutrition' },
    { name: 'Smile', component: Smile, label: 'Mental Health' }
  ];

  useEffect(() => {
    if (isEditing) {
      fetchHabit();
    }
  }, [id]);

  const fetchHabit = async () => {
    try {
      const response = await axios.get(`${API}/habits`);
      const habit = response.data.find(h => h.id === id);
      if (habit) {
        setFormData({
          name: habit.name,
          description: habit.description || '',
          color: habit.color,
          icon: habit.icon,
          target_frequency: habit.target_frequency
        });
      }
    } catch (error) {
      toast.error('Failed to load habit');
      navigate('/');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (isEditing) {
        await axios.put(`${API}/habits/${id}`, formData);
        toast.success('Habit updated successfully!');
      } else {
        await axios.post(`${API}/habits`, formData);
        toast.success('Habit created successfully!');
      }
      navigate('/');
    } catch (error) {
      toast.error(isEditing ? 'Failed to update habit' : 'Failed to create habit');
    }
    setLoading(false);
  };

  const getIconComponent = (iconName) => {
    const iconObj = icons.find(i => i.name === iconName);
    return iconObj ? iconObj.component : Target;
  };

  const IconComponent = getIconComponent(formData.icon);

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
          <h1 className="text-3xl font-bold text-slate-800">
            {isEditing ? 'Edit Habit' : 'Create New Habit'}
          </h1>
        </div>

        <div className="max-w-2xl mx-auto">
          <Card className="shadow-soft">
            <CardHeader>
              <CardTitle className="flex items-center space-x-3">
                <div 
                  className="p-2 rounded-lg"
                  style={{ backgroundColor: `${formData.color}20` }}
                >
                  <IconComponent 
                    className="w-6 h-6" 
                    style={{ color: formData.color }}
                  />
                </div>
                <span>Habit Details</span>
              </CardTitle>
            </CardHeader>

            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-8">
                {/* Basic Info */}
                <div className="space-y-6">
                  <div className="space-y-2">
                    <Label htmlFor="name" className="text-sm font-medium text-slate-700">
                      Habit Name *
                    </Label>
                    <Input
                      id="name"
                      type="text"
                      placeholder="e.g., Brush teeth, Exercise, Read for 30 minutes"
                      value={formData.name}
                      onChange={(e) => setFormData({...formData, name: e.target.value})}
                      required
                      className="h-12 border-slate-200 focus:border-blue-500"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="description" className="text-sm font-medium text-slate-700">
                      Description (Optional)
                    </Label>
                    <Textarea
                      id="description"
                      placeholder="Add a brief description of your habit"
                      value={formData.description}
                      onChange={(e) => setFormData({...formData, description: e.target.value})}
                      className="min-h-[100px] border-slate-200 focus:border-blue-500"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="frequency" className="text-sm font-medium text-slate-700">
                      Target Frequency (per day)
                    </Label>
                    <Input
                      id="frequency"
                      type="number"
                      min="1"
                      max="10"
                      value={formData.target_frequency}
                      onChange={(e) => setFormData({...formData, target_frequency: parseInt(e.target.value)})}
                      className="h-12 border-slate-200 focus:border-blue-500"
                    />
                    <p className="text-sm text-slate-500">
                      How many times per day do you want to complete this habit?
                    </p>
                  </div>
                </div>

                {/* Color Selection */}
                <div className="space-y-4">
                  <Label className="text-sm font-medium text-slate-700">Choose Color</Label>
                  <div className="grid grid-cols-4 gap-3">
                    {colors.map((color) => (
                      <button
                        key={color.value}
                        type="button"
                        onClick={() => setFormData({...formData, color: color.value})}
                        className={`p-4 rounded-xl border-2 transition-all duration-200 ${
                          formData.color === color.value 
                            ? 'border-slate-400 shadow-md' 
                            : 'border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <div className={`w-8 h-8 ${color.bg} rounded-full mx-auto mb-2`}></div>
                        <span className="text-xs text-slate-600">{color.name}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Icon Selection */}
                <div className="space-y-4">
                  <Label className="text-sm font-medium text-slate-700">Choose Icon</Label>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                    {icons.map((icon) => {
                      const Icon = icon.component;
                      return (
                        <button
                          key={icon.name}
                          type="button"
                          onClick={() => setFormData({...formData, icon: icon.name})}
                          className={`p-4 rounded-xl border-2 transition-all duration-200 flex items-center space-x-3 ${
                            formData.icon === icon.name 
                              ? 'border-slate-400 shadow-md bg-slate-50' 
                              : 'border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          <Icon 
                            className="w-5 h-5" 
                            style={{ color: formData.color }}
                          />
                          <span className="text-sm text-slate-700">{icon.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Preview */}
                <div className="p-6 bg-slate-50 rounded-xl">
                  <Label className="text-sm font-medium text-slate-700 mb-4 block">Preview</Label>
                  <div className="bg-white rounded-xl p-4 border border-slate-200">
                    <div className="flex items-center space-x-3 mb-3">
                      <div 
                        className="p-2 rounded-lg"
                        style={{ backgroundColor: `${formData.color}20` }}
                      >
                        <IconComponent 
                          className="w-6 h-6" 
                          style={{ color: formData.color }}
                        />
                      </div>
                      <div>
                        <h3 className="font-semibold text-slate-800">
                          {formData.name || 'Habit Name'}
                        </h3>
                        {formData.description && (
                          <p className="text-sm text-slate-600">{formData.description}</p>
                        )}
                      </div>
                    </div>
                    <Badge variant="secondary" className="text-xs">
                      {formData.target_frequency}x per day
                    </Badge>
                  </div>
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
                    disabled={loading || !formData.name.trim()}
                    className="flex-1 h-12 btn-primary"
                  >
                    {loading 
                      ? (isEditing ? 'Updating...' : 'Creating...') 
                      : (isEditing ? 'Update Habit' : 'Create Habit')
                    }
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default HabitForm;