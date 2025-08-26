import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import {
  Download,
  Copy,
  ZoomIn,
  ZoomOut,
  Layers,
  Settings,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface DiagramControlsProps {
  onDownloadPNG?: () => void;
  onCopyMermaid?: () => void;
  onZoomIn?: () => void;
  onZoomOut?: () => void;
  onToggleLayer?: (layer: string, enabled: boolean) => void;
  onCustomize?: () => void;
  enableZoom?: boolean;
  onToggleZoom?: (enabled: boolean) => void;
}

const DiagramControls: React.FC<DiagramControlsProps> = ({
  onDownloadPNG = () => {},
  onCopyMermaid = () => {},
  onZoomIn = () => {},
  onZoomOut = () => {},
  onToggleLayer = () => {},
  onCustomize = () => {},
  enableZoom = true,
  onToggleZoom = () => {},
}) => {
  const [layers, setLayers] = useState({
    frontend: true,
    backend: true,
    data: true,
  });

  const handleLayerToggle = (layer: keyof typeof layers) => {
    const newValue = !layers[layer];
    setLayers({ ...layers, [layer]: newValue });
    onToggleLayer(layer, newValue);
  };

  return (
    <div className="w-full bg-background border-b p-2 flex items-center justify-between">
      <div className="flex items-center space-x-2">
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="outline" size="sm" onClick={onCustomize}>
                <Settings className="h-4 w-4 mr-1" />
                Customize Diagram
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <p>Customize diagram appearance and layout</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>

        <Separator orientation="vertical" className="h-6" />

        <DropdownMenu>
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm">
                    <Layers className="h-4 w-4 mr-1" />
                    Layers
                  </Button>
                </DropdownMenuTrigger>
              </TooltipTrigger>
              <TooltipContent>
                <p>Toggle visibility of diagram layers</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
          <DropdownMenuContent>
            <div className="p-2">
              <div className="flex items-center space-x-2 mb-2">
                <Switch
                  id="frontend-layer"
                  checked={layers.frontend}
                  onCheckedChange={() => handleLayerToggle("frontend")}
                />
                <Label htmlFor="frontend-layer">Frontend Layer</Label>
              </div>
              <div className="flex items-center space-x-2 mb-2">
                <Switch
                  id="backend-layer"
                  checked={layers.backend}
                  onCheckedChange={() => handleLayerToggle("backend")}
                />
                <Label htmlFor="backend-layer">Backend Layer</Label>
              </div>
              <div className="flex items-center space-x-2">
                <Switch
                  id="data-layer"
                  checked={layers.data}
                  onCheckedChange={() => handleLayerToggle("data")}
                />
                <Label htmlFor="data-layer">Data Layer</Label>
              </div>
            </div>
          </DropdownMenuContent>
        </DropdownMenu>

        <Separator orientation="vertical" className="h-6" />

        <DropdownMenu>
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm">
                    <Download className="h-4 w-4 mr-1" />
                    Export Diagram
                  </Button>
                </DropdownMenuTrigger>
              </TooltipTrigger>
              <TooltipContent>
                <p>Export diagram in different formats</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
          <DropdownMenuContent>
            <DropdownMenuItem onClick={onDownloadPNG}>
              <Download className="h-4 w-4 mr-2" /> Download PNG
            </DropdownMenuItem>
            <DropdownMenuItem onClick={onCopyMermaid}>
              <Copy className="h-4 w-4 mr-2" /> Copy Mermaid.js Code
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="flex items-center space-x-4">
        <div className="flex items-center space-x-2">
          <Label htmlFor="enable-zoom" className="text-sm">
            Enable Zoom
          </Label>
          <Switch
            id="enable-zoom"
            checked={enableZoom}
            onCheckedChange={onToggleZoom}
          />
        </div>

        <div className="flex items-center space-x-1">
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={onZoomOut}
                  disabled={!enableZoom}
                >
                  <ZoomOut className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>Zoom out</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>

          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={onZoomIn}
                  disabled={!enableZoom}
                >
                  <ZoomIn className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>Zoom in</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
      </div>
    </div>
  );
};

export default DiagramControls;
