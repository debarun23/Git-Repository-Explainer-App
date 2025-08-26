import React, { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Download, ZoomIn, ZoomOut, Layers } from "lucide-react";
import DiagramControls from "./DiagramControls";

interface DiagramViewerProps {
  repositoryData?: {
    name: string;
    structure: any;
    layers: {
      frontend: any[];
      backend: any[];
      data: any[];
    };
  };
}

const DiagramViewer = ({
  repositoryData = {
    name: "streamlit/streamlit",
    structure: {},
    layers: {
      frontend: [
        { name: "Client Browser", type: "component" },
        { name: "Frontend Application", type: "component" },
        { name: "Component Library", type: "component" },
        { name: "UI Elements", type: "component" },
        { name: "Widget System", type: "component" },
      ],
      backend: [
        { name: "WebSocket Handler", type: "component" },
        { name: "Web Server", type: "component" },
        { name: "Script Runner", type: "component" },
        { name: "State Management", type: "component" },
        { name: "Media File Manager", type: "component" },
        { name: "Component Registry", type: "component" },
        { name: "Session Manager", type: "component" },
      ],
      data: [
        { name: "Cache Storage", type: "component" },
        { name: "Protocol Definitions", type: "component" },
      ],
    },
  },
}: DiagramViewerProps) => {
  const [zoomLevel, setZoomLevel] = useState(100);
  const [activeTab, setActiveTab] = useState("architecture");
  const [visibleLayers, setVisibleLayers] = useState({
    frontend: true,
    backend: true,
    data: true,
  });

  const handleZoomIn = () => {
    setZoomLevel((prev) => Math.min(prev + 10, 200));
  };

  const handleZoomOut = () => {
    setZoomLevel((prev) => Math.max(prev - 10, 50));
  };

  const toggleLayer = (layer: "frontend" | "backend" | "data") => {
    setVisibleLayers((prev) => ({
      ...prev,
      [layer]: !prev[layer],
    }));
  };

  return (
    <Card className="w-full bg-background border-2 border-border">
      <DiagramControls />
      <CardContent className="p-6">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <div className="flex justify-between items-center mb-4">
            <TabsList>
              <TabsTrigger value="architecture">Architecture</TabsTrigger>
              <TabsTrigger value="components">Components</TabsTrigger>
              <TabsTrigger value="dependencies">Dependencies</TabsTrigger>
            </TabsList>

            <div className="flex items-center space-x-2">
              <Button variant="outline" size="sm" onClick={handleZoomOut}>
                <ZoomOut className="h-4 w-4" />
              </Button>
              <Slider
                className="w-32"
                value={[zoomLevel]}
                min={50}
                max={200}
                step={5}
                onValueChange={(value) => setZoomLevel(value[0])}
              />
              <Button variant="outline" size="sm" onClick={handleZoomIn}>
                <ZoomIn className="h-4 w-4" />
              </Button>
              <Button variant="outline" size="sm">
                <Download className="h-4 w-4" />
                <span className="ml-2">Export</span>
              </Button>
            </div>
          </div>

          <TabsContent value="architecture" className="mt-0">
            <div className="relative w-full h-[600px] overflow-auto border rounded-md p-4 bg-white">
              <div
                style={{
                  transform: `scale(${zoomLevel / 100})`,
                  transformOrigin: "top left",
                }}
                className="transition-transform duration-200"
              >
                {/* Architecture Diagram */}
                <div className="flex flex-col items-center">
                  <div className="mb-8 text-center">
                    <h2 className="text-xl font-bold">{repositoryData.name}</h2>
                    <p className="text-sm text-muted-foreground">
                      Architecture Diagram
                    </p>
                  </div>

                  <div className="flex gap-8">
                    {/* Frontend Layer */}
                    {visibleLayers.frontend && (
                      <div className="border rounded-md p-4 bg-blue-50 min-w-[300px]">
                        <h3 className="text-lg font-semibold mb-4 text-center">
                          Frontend Layer
                        </h3>
                        <div className="flex flex-col gap-4">
                          {repositoryData.layers.frontend.map(
                            (component, index) => (
                              <div
                                key={index}
                                className="border rounded-md p-3 bg-white text-center shadow-sm hover:shadow-md transition-shadow"
                              >
                                {component.name}
                              </div>
                            ),
                          )}
                        </div>
                      </div>
                    )}

                    {/* Backend Layer */}
                    {visibleLayers.backend && (
                      <div className="border rounded-md p-4 bg-green-50 min-w-[300px]">
                        <h3 className="text-lg font-semibold mb-4 text-center">
                          Backend Layer
                        </h3>
                        <div className="flex flex-col gap-4">
                          {repositoryData.layers.backend.map(
                            (component, index) => (
                              <div
                                key={index}
                                className="border rounded-md p-3 bg-white text-center shadow-sm hover:shadow-md transition-shadow"
                              >
                                {component.name}
                              </div>
                            ),
                          )}
                        </div>
                      </div>
                    )}

                    {/* Data Layer */}
                    {visibleLayers.data && (
                      <div className="border rounded-md p-4 bg-yellow-50 min-w-[300px]">
                        <h3 className="text-lg font-semibold mb-4 text-center">
                          Data Layer
                        </h3>
                        <div className="flex flex-col gap-4">
                          {repositoryData.layers.data.map(
                            (component, index) => (
                              <div
                                key={index}
                                className="border rounded-md p-3 bg-white text-center shadow-sm hover:shadow-md transition-shadow"
                              >
                                {component.name}
                              </div>
                            ),
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex gap-2 mt-4">
              <Button
                variant={visibleLayers.frontend ? "default" : "outline"}
                size="sm"
                onClick={() => toggleLayer("frontend")}
              >
                <Layers className="h-4 w-4 mr-2" />
                Frontend
              </Button>
              <Button
                variant={visibleLayers.backend ? "default" : "outline"}
                size="sm"
                onClick={() => toggleLayer("backend")}
              >
                <Layers className="h-4 w-4 mr-2" />
                Backend
              </Button>
              <Button
                variant={visibleLayers.data ? "default" : "outline"}
                size="sm"
                onClick={() => toggleLayer("data")}
              >
                <Layers className="h-4 w-4 mr-2" />
                Data
              </Button>
            </div>
          </TabsContent>

          <TabsContent value="components" className="mt-0">
            <div className="border rounded-md p-6 h-[600px] overflow-auto bg-white">
              <h3 className="text-lg font-semibold mb-4">
                Component Hierarchy
              </h3>
              <p className="text-muted-foreground mb-6">
                Displaying component relationships and dependencies
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {[
                  ...repositoryData.layers.frontend,
                  ...repositoryData.layers.backend,
                  ...repositoryData.layers.data,
                ].map((component, index) => (
                  <Card
                    key={index}
                    className="hover:shadow-md transition-shadow"
                  >
                    <CardContent className="p-4">
                      <h4 className="font-medium">{component.name}</h4>
                      <p className="text-sm text-muted-foreground">
                        Type: {component.type}
                      </p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          </TabsContent>

          <TabsContent value="dependencies" className="mt-0">
            <div className="border rounded-md p-6 h-[600px] overflow-auto bg-white">
              <h3 className="text-lg font-semibold mb-4">Dependencies Graph</h3>
              <p className="text-muted-foreground mb-6">
                Visualizing package dependencies and relationships
              </p>

              <div className="flex justify-center items-center h-full">
                <p className="text-muted-foreground">
                  Dependencies visualization will appear here
                </p>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
};

export default DiagramViewer;
