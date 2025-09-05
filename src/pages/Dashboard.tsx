import { Link } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Clock, FileText, Phone, Layers, Zap, Shield, CheckCircle } from 'lucide-react';
import logo from "@/assets/revsquared-logo.png";

const Dashboard = () => {
  const tools = [
    {
      title: "DataFlow Pro Engine",
      description: "AI-powered data processing suite - clean prospects, map timezones, remove duplicates, and optimize contact lists for maximum sales efficiency.",
      icon: Layers,
      path: "/combined-csv-processor",
      gradient: "from-primary to-accent"
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="flex justify-center mb-6">
            <img src={logo} alt="DataFlow Pro Logo" className="h-24 w-24" />
          </div>
          <h1 className="text-4xl md:text-6xl font-bold mb-4">
            <span className="bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
              DataFlow
            </span>
            <span className="text-white"> Pro</span>
          </h1>
          <p className="text-lg md:text-xl text-slate-300 max-w-2xl mx-auto">
            Professional-grade data processing tools for sales teams. Clean, enrich, and optimize your prospect data with AI-powered precision.
          </p>
        </div>

        {/* Tools Grid */}
        <div className="max-w-2xl mx-auto grid grid-cols-1 gap-6">
          {tools.map((tool) => {
            const IconComponent = tool.icon;
            return (
              <Link key={tool.path} to={tool.path} className="group">
                <Card className="h-full transition-all duration-300 hover:shadow-2xl hover:-translate-y-2 bg-slate-800/50 border-slate-700 hover:border-primary/50 backdrop-blur-sm">
                  <CardHeader className="text-center pb-4">
                    <div className={`w-16 h-16 mx-auto rounded-lg bg-gradient-to-br ${tool.gradient} flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300 shadow-lg`}>
                      <IconComponent className="h-8 w-8 text-white" />
                    </div>
                    <CardTitle className="text-xl font-semibold text-white group-hover:text-primary transition-colors">
                      {tool.title}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <CardDescription className="text-center text-slate-300 leading-relaxed">
                      {tool.description}
                    </CardDescription>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>

        {/* Features Section */}
        <div className="max-w-4xl mx-auto mt-16">
          <div className="text-center mb-8">
            <h2 className="text-3xl font-bold text-white mb-2">Why Choose DataFlow Pro?</h2>
            <p className="text-slate-300">Enterprise-grade tools built for sales professionals</p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="text-center group">
              <div className="w-16 h-16 bg-gradient-to-r from-green-500 to-emerald-500 rounded-full flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform duration-300 shadow-lg">
                <Zap className="h-8 w-8 text-white" />
              </div>
              <h3 className="text-xl font-semibold text-white mb-2">Lightning Fast</h3>
              <p className="text-slate-300">Process thousands of records in seconds with our optimized AI-powered algorithms.</p>
            </div>
            
            <div className="text-center group">
              <div className="w-16 h-16 bg-gradient-to-r from-primary to-accent rounded-full flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform duration-300 shadow-lg">
                <CheckCircle className="h-8 w-8 text-white" />
              </div>
              <h3 className="text-xl font-semibold text-white mb-2">Smart Detection</h3>
              <p className="text-slate-300">AI-powered detection for phone numbers, duplicates, timezones, and data quality issues.</p>
            </div>
            
            <div className="text-center group">
              <div className="w-16 h-16 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform duration-300 shadow-lg">
                <Shield className="h-8 w-8 text-white" />
              </div>
              <h3 className="text-xl font-semibold text-white mb-2">Secure & Private</h3>
              <p className="text-slate-300">Enterprise-grade security. All processing happens locally - your data never leaves your device.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;