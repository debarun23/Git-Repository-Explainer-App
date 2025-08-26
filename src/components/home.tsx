import React, { useState, useEffect } from "react";
import RepositoryInput from "./RepositoryInput";
import DiagramViewer from "./DiagramViewer";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Download,
  Copy,
  FileText,
  GitBranch,
  Code,
  Layers,
  Lightbulb,
  Users,
  Workflow,
} from "lucide-react";
import mermaid from "mermaid";
import OpenAI from "openai";

interface GitHubFile {
  name: string;
  path: string;
  type: string;
  size?: number;
  download_url?: string;
}

interface RepositoryData {
  name: string;
  description: string;
  language: string;
  topics: string[];
  files: GitHubFile[];
  readme?: string;
  packageJson?: any;
}

interface AnalysisResult {
  overview: string;
  projectDescription: string;
  howItWorks: string;
  fileTree: { path: string; purpose: string }[];
  techStack: string[];
  architecture: {
    frontend: string[];
    backend: string[];
    data: string[];
  };
  insights: string[];
  mermaidDiagram: string;
  userFlowDiagram: string;
  userFlowDescription: string;
}

export default function Home() {
  const [repositoryUrl, setRepositoryUrl] = useState<string>("");
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [repositoryData, setRepositoryData] = useState<RepositoryData | null>(
    null,
  );
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(
    null,
  );
  const [error, setError] = useState<string | null>(null);
  const [mermaidSvg, setMermaidSvg] = useState<string>("");
  const [userFlowSvg, setUserFlowSvg] = useState<string>("");
  const [openaiApiKey, setOpenaiApiKey] = useState<string>("");

  useEffect(() => {
    mermaid.initialize({
      startOnLoad: false,
      theme: "default",
      securityLevel: "loose",
    });
  }, []);

  const extractOwnerAndRepo = (
    url: string,
  ): { owner: string; repo: string } | null => {
    const match = url.match(/github\.com\/([^/]+)\/([^/]+)/);
    if (match) {
      return { owner: match[1], repo: match[2] };
    }
    return null;
  };

  const fetchRepositoryData = async (
    owner: string,
    repo: string,
  ): Promise<RepositoryData> => {
    const baseUrl = "https://api.github.com";

    // Fetch repository info
    const repoResponse = await fetch(`${baseUrl}/repos/${owner}/${repo}`);
    if (!repoResponse.ok) throw new Error("Repository not found");
    const repoInfo = await repoResponse.json();

    // Fetch repository contents
    const contentsResponse = await fetch(
      `${baseUrl}/repos/${owner}/${repo}/contents`,
    );
    if (!contentsResponse.ok)
      throw new Error("Failed to fetch repository contents");
    const contents = await contentsResponse.json();

    // Fetch README if exists
    let readme = "";
    try {
      const readmeResponse = await fetch(
        `${baseUrl}/repos/${owner}/${repo}/readme`,
      );
      if (readmeResponse.ok) {
        const readmeData = await readmeResponse.json();
        readme = atob(readmeData.content);
      }
    } catch (e) {
      // README not found, continue without it
    }

    // Fetch package.json if exists
    let packageJson = null;
    try {
      const packageResponse = await fetch(
        `${baseUrl}/repos/${owner}/${repo}/contents/package.json`,
      );
      if (packageResponse.ok) {
        const packageData = await packageResponse.json();
        packageJson = JSON.parse(atob(packageData.content));
      }
    } catch (e) {
      // package.json not found, continue without it
    }

    return {
      name: repoInfo.full_name,
      description: repoInfo.description || "No description available",
      language: repoInfo.language || "Unknown",
      topics: repoInfo.topics || [],
      files: contents,
      readme,
      packageJson,
    };
  };

  const generateProjectDescription = async (
    data: RepositoryData,
  ): Promise<{
    description: string;
    howItWorks: string;
    userFlowDescription: string;
    userFlowDiagram: string;
  }> => {
    if (!openaiApiKey) {
      return {
        description: data.description || "A software project hosted on GitHub.",
        howItWorks:
          "This project follows standard software development practices with modular architecture and clean code principles.",
        userFlowDescription:
          "Users interact with this application through a standard web interface.",
        userFlowDiagram:
          "graph TD\n    A[User] --> B[Application]\n    B --> C[Output]",
      };
    }

    try {
      const openai = new OpenAI({
        apiKey: openaiApiKey,
        dangerouslyAllowBrowser: true,
      });

      const fileList = data.files
        .slice(0, 20)
        .map((f) => f.name)
        .join(", ");
      const techInfo = `Language: ${data.language}, Files: ${fileList}`;
      const readmeSnippet = data.readme
        ? data.readme.substring(0, 1000)
        : "No README available";

      const prompt = `Analyze this GitHub repository and provide:

1. PROJECT DESCRIPTION: What this project is and its main purpose (2-3 sentences)
2. HOW IT WORKS: Step-by-step internal workflow explanation (4-5 bullet points)
3. USER FLOW DESCRIPTION: How an end-user interacts with this project (3-4 sentences)
4. USER FLOW MERMAID: Create a Mermaid.js flowchart showing user interaction flow

Repository Info:
- Name: ${data.name}
- Description: ${data.description}
- Language: ${data.language}
- Tech Info: ${techInfo}
- README: ${readmeSnippet}

Format your response as JSON:
{
  "description": "...",
  "howItWorks": "...",
  "userFlowDescription": "...",
  "userFlowDiagram": "graph TD\n    A[...] --> B[...]\n    ..."
}`;

      const response = await openai.chat.completions.create({
        model: "gpt-3.5-turbo",
        messages: [{ role: "user", content: prompt }],
        max_tokens: 1000,
        temperature: 0.7,
      });

      const result = JSON.parse(response.choices[0].message.content || "{}");
      return {
        description:
          result.description ||
          data.description ||
          "A software project hosted on GitHub.",
        howItWorks:
          result.howItWorks ||
          "This project follows standard software development practices.",
        userFlowDescription:
          result.userFlowDescription ||
          "Users interact with this application through a standard interface.",
        userFlowDiagram:
          result.userFlowDiagram ||
          "graph TD\n    A[User] --> B[Application]\n    B --> C[Output]",
      };
    } catch (error) {
      console.error("OpenAI API error:", error);
      return {
        description: data.description || "A software project hosted on GitHub.",
        howItWorks:
          "This project follows standard software development practices with modular architecture and clean code principles.",
        userFlowDescription:
          "Users interact with this application through a standard web interface.",
        userFlowDiagram:
          "graph TD\n    A[User] --> B[Application]\n    B --> C[Output]",
      };
    }
  };

  const analyzeRepository = async (
    data: RepositoryData,
  ): Promise<AnalysisResult> => {
    const fileExtensions = data.files
      .map((f) => f.name.split(".").pop()?.toLowerCase())
      .filter(Boolean);
    const uniqueExtensions = [...new Set(fileExtensions)];

    // Determine tech stack based on files and package.json
    const techStack = [];
    if (data.packageJson) {
      const deps = {
        ...data.packageJson.dependencies,
        ...data.packageJson.devDependencies,
      };
      Object.keys(deps).forEach((dep) => {
        if (
          ["react", "vue", "angular", "svelte"].some((fw) => dep.includes(fw))
        ) {
          techStack.push(dep);
        }
      });
    }

    // Add languages based on file extensions
    const langMap: { [key: string]: string } = {
      js: "JavaScript",
      ts: "TypeScript",
      py: "Python",
      java: "Java",
      cpp: "C++",
      c: "C",
      go: "Go",
      rs: "Rust",
      php: "PHP",
      rb: "Ruby",
      swift: "Swift",
      kt: "Kotlin",
      dart: "Dart",
    };

    uniqueExtensions.forEach((ext) => {
      if (langMap[ext!]) techStack.push(langMap[ext!]);
    });

    // Categorize architecture components
    const frontend = [];
    const backend = [];
    const dataLayer = [];

    if (
      fileExtensions.includes("js") ||
      fileExtensions.includes("ts") ||
      fileExtensions.includes("jsx") ||
      fileExtensions.includes("tsx")
    ) {
      frontend.push("Frontend Application");
    }
    if (fileExtensions.includes("html") || fileExtensions.includes("css")) {
      frontend.push("Web Interface");
    }
    if (data.packageJson?.dependencies?.react)
      frontend.push("React Components");
    if (data.packageJson?.dependencies?.vue) frontend.push("Vue Components");

    if (fileExtensions.includes("py")) backend.push("Python Server");
    if (fileExtensions.includes("js") || fileExtensions.includes("ts"))
      backend.push("Node.js Server");
    if (fileExtensions.includes("java")) backend.push("Java Application");
    if (fileExtensions.includes("go")) backend.push("Go Service");

    if (
      data.files.some(
        (f) => f.name.includes("database") || f.name.includes("db"),
      )
    ) {
      dataLayer.push("Database Layer");
    }
    if (
      data.files.some(
        (f) => f.name.includes("cache") || f.name.includes("redis"),
      )
    ) {
      dataLayer.push("Cache Layer");
    }
    if (
      data.files.some(
        (f) => f.name.includes("config") || f.name.includes("env"),
      )
    ) {
      dataLayer.push("Configuration");
    }

    // Generate file tree with purposes
    const fileTree = data.files.slice(0, 20).map((file) => ({
      path: file.path,
      purpose: generateFilePurpose(file.name, file.type),
    }));

    // Generate insights
    const insights = [
      `This repository uses ${data.language} as the primary language`,
      `Contains ${data.files.length} files and directories`,
      `Tech stack includes: ${techStack.slice(0, 5).join(", ")}`,
      data.topics.length > 0
        ? `Tagged with: ${data.topics.join(", ")}`
        : "No specific tags",
      "Suitable for modern web development practices",
    ];

    // Generate project description and user flow using OpenAI
    const aiGenerated = await generateProjectDescription(data);

    // Generate Mermaid diagram
    const mermaidDiagram = generateMermaidDiagram(frontend, backend, dataLayer);

    return {
      overview: data.description,
      projectDescription: aiGenerated.description,
      howItWorks: aiGenerated.howItWorks,
      fileTree,
      techStack: [...new Set(techStack)],
      architecture: { frontend, backend, data: dataLayer },
      insights,
      mermaidDiagram,
      userFlowDiagram: aiGenerated.userFlowDiagram,
      userFlowDescription: aiGenerated.userFlowDescription,
    };
  };

  const generateFilePurpose = (filename: string, type: string): string => {
    if (type === "dir") return "Directory containing related files";

    const purposeMap: { [key: string]: string } = {
      "package.json": "Node.js project configuration and dependencies",
      "README.md": "Project documentation and setup instructions",
      "index.html": "Main HTML entry point",
      "index.js": "Main JavaScript entry point",
      "index.ts": "Main TypeScript entry point",
      "App.js": "Main React application component",
      "App.tsx": "Main React application component (TypeScript)",
      ".gitignore": "Git ignore rules for version control",
      "tsconfig.json": "TypeScript compiler configuration",
      "vite.config.js": "Vite build tool configuration",
      "tailwind.config.js": "Tailwind CSS configuration",
    };

    if (purposeMap[filename]) return purposeMap[filename];

    const ext = filename.split(".").pop()?.toLowerCase();
    const extPurposeMap: { [key: string]: string } = {
      js: "JavaScript source file",
      ts: "TypeScript source file",
      jsx: "React component file",
      tsx: "React component file (TypeScript)",
      css: "Stylesheet for styling",
      html: "HTML markup file",
      json: "JSON configuration or data file",
      md: "Markdown documentation file",
      py: "Python source file",
      java: "Java source file",
    };

    return extPurposeMap[ext!] || "Source code file";
  };

  const generateMermaidDiagram = (
    frontend: string[],
    backend: string[],
    data: string[],
  ): string => {
    let diagram = "graph TD\n";

    // Start with user/system entry point
    diagram += `    A[User/System Entry Point] --> B{Repository Type?}\n`;

    // Determine project type and flow
    const hasReact = repositoryData?.packageJson?.dependencies?.react;
    const hasExpress = repositoryData?.packageJson?.dependencies?.express;
    const hasNextJs = repositoryData?.packageJson?.dependencies?.next;
    const hasVite = repositoryData?.packageJson?.devDependencies?.vite;
    const hasDatabase = data.some(
      (d) =>
        d.toLowerCase().includes("database") || d.toLowerCase().includes("db"),
    );
    const hasAPI =
      backend.length > 0 ||
      repositoryData?.files.some(
        (f) => f.name.includes("api") || f.name.includes("server"),
      );
    const hasConfig = repositoryData?.files.some(
      (f) => f.name.includes("config") || f.name.includes(".env"),
    );
    const hasTests = repositoryData?.files.some(
      (f) => f.name.includes("test") || f.name.includes("spec"),
    );
    const hasDocs = repositoryData?.files.some(
      (f) => f.name.includes("README") || f.name.includes("docs"),
    );
    const hasCI = repositoryData?.files.some((f) =>
      f.path.includes(".github/workflows"),
    );

    // Branch based on project type
    if (hasReact || hasNextJs || hasVite) {
      diagram += `    B -->|Web Application| C[Initialize Application]\n`;
      diagram += `    C --> D[Load Configuration]\n`;

      if (hasConfig) {
        diagram += `    D --> E{Config Valid?}\n`;
        diagram += `    E -->|No| F[Show Error Message]\n`;
        diagram += `    F --> D\n`;
        diagram += `    E -->|Yes| G[Setup Environment]\n`;
      } else {
        diagram += `    D --> G[Setup Environment]\n`;
      }

      diagram += `    G --> H[Render UI Components]\n`;

      if (frontend.length > 0) {
        frontend.forEach((item, index) => {
          diagram += `    H --> F${index}["${item}"]\n`;
        });
      }

      if (hasAPI) {
        diagram += `    H --> I[Initialize API Client]\n`;
        diagram += `    I --> J{API Available?}\n`;
        diagram += `    J -->|No| K[Show Offline Mode]\n`;
        diagram += `    J -->|Yes| L[Fetch Initial Data]\n`;
        diagram += `    L --> M[Update UI State]\n`;
        diagram += `    M --> N[User Interaction Ready]\n`;
      } else {
        diagram += `    H --> N[User Interaction Ready]\n`;
      }

      // User interaction flows
      diagram += `    N --> O[User Actions]\n`;
      diagram += `    O --> P{Action Type?}\n`;
      diagram += `    P -->|Form Submit| Q[Validate Input]\n`;
      diagram += `    Q --> R{Valid?}\n`;
      diagram += `    R -->|No| S[Show Validation Errors]\n`;
      diagram += `    S --> O\n`;
      diagram += `    R -->|Yes| T[Process Request]\n`;

      if (hasAPI) {
        diagram += `    T --> U[Send API Request]\n`;
        diagram += `    U --> V{Request Success?}\n`;
        diagram += `    V -->|No| W[Handle Error]\n`;
        diagram += `    W --> X[Show Error Message]\n`;
        diagram += `    V -->|Yes| Y[Update Application State]\n`;
        diagram += `    Y --> Z[Re-render Components]\n`;
      } else {
        diagram += `    T --> Y[Update Application State]\n`;
        diagram += `    Y --> Z[Re-render Components]\n`;
      }

      diagram += `    P -->|Navigation| AA[Route Change]\n`;
      diagram += `    AA --> BB[Load New Component]\n`;
      diagram += `    BB --> CC[Update Browser History]\n`;
      diagram += `    CC --> N\n`;
    } else if (backend.length > 0) {
      diagram += `    B -->|Server Application| C[Start Server]\n`;
      diagram += `    C --> D[Load Configuration]\n`;
      diagram += `    D --> E[Initialize Middleware]\n`;
      diagram += `    E --> F[Setup Routes]\n`;

      if (hasDatabase) {
        diagram += `    F --> G[Connect to Database]\n`;
        diagram += `    G --> H{DB Connection?}\n`;
        diagram += `    H -->|Failed| I[Log Error & Retry]\n`;
        diagram += `    I --> G\n`;
        diagram += `    H -->|Success| J[Server Ready]\n`;
      } else {
        diagram += `    F --> J[Server Ready]\n`;
      }

      diagram += `    J --> K[Listen for Requests]\n`;
      diagram += `    K --> L[Incoming Request]\n`;
      diagram += `    L --> M{Request Type?}\n`;
      diagram += `    M -->|GET| N[Handle GET Request]\n`;
      diagram += `    M -->|POST| O[Handle POST Request]\n`;
      diagram += `    M -->|PUT/PATCH| P[Handle UPDATE Request]\n`;
      diagram += `    M -->|DELETE| Q[Handle DELETE Request]\n`;

      diagram += `    N --> R[Fetch Data]\n`;
      diagram += `    O --> S[Validate Payload]\n`;
      diagram += `    P --> S\n`;
      diagram += `    Q --> T[Verify Permissions]\n`;

      diagram += `    S --> U{Valid Data?}\n`;
      diagram += `    U -->|No| V[Return 400 Error]\n`;
      diagram += `    U -->|Yes| W[Process Data]\n`;

      if (hasDatabase) {
        diagram += `    R --> X[Query Database]\n`;
        diagram += `    W --> Y[Update Database]\n`;
        diagram += `    T --> Z[Delete from Database]\n`;
        diagram += `    X --> AA{Query Success?}\n`;
        diagram += `    Y --> AA\n`;
        diagram += `    Z --> AA\n`;
        diagram += `    AA -->|No| BB[Return 500 Error]\n`;
        diagram += `    AA -->|Yes| CC[Return Success Response]\n`;
      } else {
        diagram += `    R --> CC[Return Success Response]\n`;
        diagram += `    W --> CC\n`;
        diagram += `    T --> CC\n`;
      }

      diagram += `    V --> DD[Log Request]\n`;
      diagram += `    BB --> DD\n`;
      diagram += `    CC --> DD\n`;
      diagram += `    DD --> K\n`;
    } else {
      diagram += `    B -->|CLI/Script| C[Parse Arguments]\n`;
      diagram += `    C --> D{Valid Args?}\n`;
      diagram += `    D -->|No| E[Show Help Message]\n`;
      diagram += `    D -->|Yes| F[Initialize Process]\n`;
      diagram += `    F --> G[Execute Main Logic]\n`;
      diagram += `    G --> H{Process Success?}\n`;
      diagram += `    H -->|No| I[Handle Error]\n`;
      diagram += `    I --> J[Log Error Details]\n`;
      diagram += `    J --> K[Exit with Error Code]\n`;
      diagram += `    H -->|Yes| L[Generate Output]\n`;
      diagram += `    L --> M[Save Results]\n`;
      diagram += `    M --> N[Exit Successfully]\n`;
    }

    // Add testing and deployment flows if present
    if (hasTests) {
      diagram += `    
    %% Testing Flow\n`;
      diagram += `    TEST1[Run Tests] --> TEST2{All Tests Pass?}\n`;
      diagram += `    TEST2 -->|No| TEST3[Show Failed Tests]\n`;
      diagram += `    TEST2 -->|Yes| TEST4[Generate Coverage Report]\n`;
    }

    if (hasCI) {
      diagram += `    
    %% CI/CD Flow\n`;
      diagram += `    CI1[Code Push] --> CI2[Trigger CI Pipeline]\n`;
      diagram += `    CI2 --> CI3[Run Automated Tests]\n`;
      diagram += `    CI3 --> CI4{Tests Pass?}\n`;
      diagram += `    CI4 -->|No| CI5[Notify Failure]\n`;
      diagram += `    CI4 -->|Yes| CI6[Build Application]\n`;
      diagram += `    CI6 --> CI7[Deploy to Environment]\n`;
    }

    if (hasDocs) {
      diagram += `    
    %% Documentation\n`;
      diagram += `    DOC1[Generate Documentation] --> DOC2[Update API Docs]\n`;
      diagram += `    DOC2 --> DOC3[Publish Documentation]\n`;
    }

    // Add styling
    diagram += `    
    %% Styling\n`;
    diagram += `    classDef entryPoint fill:#ff9999\n`;
    diagram += `    classDef process fill:#99ccff\n`;
    diagram += `    classDef decision fill:#ffcc99\n`;
    diagram += `    classDef error fill:#ffb3b3\n`;
    diagram += `    classDef success fill:#b3ffb3\n`;
    diagram += `    classDef database fill:#e6ccff\n`;

    diagram += `    class A entryPoint\n`;
    diagram += `    class B,C,D,G,H decision\n`;
    diagram += `    class F,I,K,S,V,W,X,BB error\n`;
    diagram += `    class CC,N,Z,M success\n`;

    if (hasDatabase) {
      diagram += `    class G,X,Y,Z database\n`;
    }

    return diagram;
  };

  const renderMermaidDiagram = async (diagramCode: string) => {
    try {
      const { svg } = await mermaid.render("mermaid-diagram", diagramCode);
      setMermaidSvg(svg);
    } catch (error) {
      console.error("Error rendering Mermaid diagram:", error);
    }
  };

  const renderUserFlowDiagram = async (diagramCode: string) => {
    try {
      const { svg } = await mermaid.render("user-flow-diagram", diagramCode);
      setUserFlowSvg(svg);
    } catch (error) {
      console.error("Error rendering User Flow diagram:", error);
    }
  };

  const handleRepositorySubmit = async (url: string) => {
    setRepositoryUrl(url);
    setIsLoading(true);
    setError(null);
    setRepositoryData(null);
    setAnalysisResult(null);
    setMermaidSvg("");
    setUserFlowSvg("");

    try {
      const repoInfo = extractOwnerAndRepo(url);
      if (!repoInfo) {
        throw new Error("Invalid GitHub URL format");
      }

      const data = await fetchRepositoryData(repoInfo.owner, repoInfo.repo);
      setRepositoryData(data);

      const analysis = await analyzeRepository(data);
      setAnalysisResult(analysis);

      await renderMermaidDiagram(analysis.mermaidDiagram);
      await renderUserFlowDiagram(analysis.userFlowDiagram);

      setIsLoading(false);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to analyze repository. Please check the URL and try again.",
      );
      setIsLoading(false);
    }
  };

  const handleDownloadPNG = () => {
    if (!mermaidSvg) return;

    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    const img = new Image();

    img.onload = () => {
      canvas.width = img.width;
      canvas.height = img.height;
      ctx?.drawImage(img, 0, 0);

      const link = document.createElement("a");
      link.download = `${repositoryData?.name.replace("/", "-")}-diagram.png`;
      link.href = canvas.toDataURL();
      link.click();
    };

    img.src = "data:image/svg+xml;base64," + btoa(mermaidSvg);
  };

  const handleCopyMermaid = () => {
    if (analysisResult?.mermaidDiagram) {
      navigator.clipboard.writeText(analysisResult.mermaidDiagram);
    }
  };

  const handleCopyUserFlow = () => {
    if (analysisResult?.userFlowDiagram) {
      navigator.clipboard.writeText(analysisResult.userFlowDiagram);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-purple-50 to-blue-50 p-6">
      <header className="mb-8 text-center">
        <h1 className="text-4xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-purple-600 to-blue-600 mb-2">
          GitHub Repository Explainer & Visualizer
        </h1>
        <p className="text-gray-600 max-w-2xl mx-auto">
          Transform any GitHub repository into detailed analysis with
          interactive architecture diagrams, tech stack insights, and
          industry-level documentation
        </p>
      </header>

      <main className="max-w-7xl mx-auto space-y-6">
        {/* OpenAI API Key Input */}
        <Card className="w-full bg-background border-2 border-blue-100 shadow-md">
          <CardContent className="p-4">
            <div className="flex flex-col md:flex-row gap-4 items-center">
              <label className="text-sm font-medium whitespace-nowrap">
                OpenAI API Key (Optional):
              </label>
              <input
                type="password"
                placeholder="sk-... (for enhanced analysis)"
                value={openaiApiKey}
                onChange={(e) => setOpenaiApiKey(e.target.value)}
                className="flex-grow px-3 py-2 border border-gray-300 rounded-md text-sm"
              />
              <p className="text-xs text-gray-500">
                Enhanced project descriptions with AI
              </p>
            </div>
          </CardContent>
        </Card>

        <RepositoryInput onGenerateDiagram={handleRepositorySubmit} />

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md">
            {error}
          </div>
        )}

        {isLoading && (
          <div className="bg-white bg-opacity-70 backdrop-blur-sm border border-gray-200 rounded-xl p-12 text-center shadow-sm">
            <div className="flex flex-col items-center justify-center space-y-4">
              <div className="w-16 h-16 border-4 border-t-purple-500 border-b-blue-500 border-l-transparent border-r-transparent rounded-full animate-spin"></div>
              <h2 className="text-xl font-medium text-gray-700">
                Analyzing Repository
              </h2>
              <p className="text-gray-500">
                Fetching repository data and generating comprehensive
                analysis...
              </p>
            </div>
          </div>
        )}

        {analysisResult && repositoryData && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Repository Overview */}
            <Card className="lg:col-span-3">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <GitBranch className="h-5 w-5" />
                  Repository Overview
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-6">
                  <div>
                    <h3 className="font-semibold text-lg">
                      {repositoryData.name}
                    </h3>
                    <p className="text-muted-foreground mb-4">
                      {analysisResult.projectDescription}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <Badge variant="secondary">
                        {repositoryData.language}
                      </Badge>
                      {repositoryData.topics.map((topic) => (
                        <Badge key={topic} variant="outline">
                          {topic}
                        </Badge>
                      ))}
                    </div>
                  </div>

                  <Separator />

                  <div>
                    <h4 className="font-semibold text-md mb-3 flex items-center gap-2">
                      <Workflow className="h-4 w-4" />
                      How It Works
                    </h4>
                    <p className="text-muted-foreground">
                      {analysisResult.howItWorks}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Architecture Diagram */}
            <Card className="lg:col-span-2">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2">
                    <Layers className="h-5 w-5" />
                    Architecture Diagram
                  </CardTitle>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleDownloadPNG}
                    >
                      <Download className="h-4 w-4 mr-1" />
                      PNG
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleCopyMermaid}
                    >
                      <Copy className="h-4 w-4 mr-1" />
                      Mermaid
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="bg-white rounded-lg p-4 border min-h-[400px] flex items-center justify-center">
                  {mermaidSvg ? (
                    <div dangerouslySetInnerHTML={{ __html: mermaidSvg }} />
                  ) : (
                    <p className="text-muted-foreground">
                      Generating diagram...
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* User Flow Diagram */}
            <Card className="lg:col-span-2">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2">
                    <Users className="h-5 w-5" />
                    User Flow Diagram
                  </CardTitle>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleCopyUserFlow}
                  >
                    <Copy className="h-4 w-4 mr-1" />
                    Copy Mermaid
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <p className="text-muted-foreground text-sm">
                    {analysisResult.userFlowDescription}
                  </p>
                  <div className="bg-white rounded-lg p-4 border min-h-[300px] flex items-center justify-center">
                    {userFlowSvg ? (
                      <div dangerouslySetInnerHTML={{ __html: userFlowSvg }} />
                    ) : (
                      <p className="text-muted-foreground">
                        Generating user flow diagram...
                      </p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">
                      Mermaid.js Code:
                    </label>
                    <Textarea
                      value={analysisResult.userFlowDiagram}
                      readOnly
                      className="font-mono text-xs h-24 resize-none"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Tech Stack */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Code className="h-5 w-5" />
                  Tech Stack
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {analysisResult.techStack.map((tech) => (
                    <Badge key={tech} variant="secondary" className="mr-2 mb-2">
                      {tech}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* File Tree */}
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  File Tree with Purpose
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-[400px]">
                  <div className="space-y-3">
                    {analysisResult.fileTree.map((file, index) => (
                      <div
                        key={index}
                        className="border-l-2 border-purple-200 pl-4"
                      >
                        <div className="font-mono text-sm font-medium">
                          {file.path}
                        </div>
                        <div className="text-sm text-muted-foreground">
                          {file.purpose}
                        </div>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>

            {/* Industry Insights */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Lightbulb className="h-5 w-5" />
                  Industry Insights
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {analysisResult.insights.map((insight, index) => (
                    <div key={index} className="flex items-start gap-2">
                      <div className="w-2 h-2 bg-purple-500 rounded-full mt-2 flex-shrink-0" />
                      <p className="text-sm">{insight}</p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {!analysisResult && !isLoading && (
          <div className="bg-white bg-opacity-70 backdrop-blur-sm border border-gray-200 rounded-xl p-8 text-center shadow-sm">
            <div className="flex flex-col items-center justify-center space-y-4">
              <div className="w-24 h-24 rounded-full bg-gradient-to-br from-purple-100 to-blue-100 flex items-center justify-center">
                <GitBranch className="h-12 w-12 text-purple-500" />
              </div>
              <h2 className="text-xl font-medium text-gray-700">
                Enter a GitHub Repository URL
              </h2>
              <p className="text-gray-500 max-w-md">
                Enter a valid GitHub repository URL above to generate
                comprehensive analysis with architecture diagrams, tech stack
                insights, and detailed documentation
              </p>
            </div>
          </div>
        )}
      </main>

      <footer className="mt-12 text-center text-gray-500 text-sm">
        <p>
          GitHub Repository Explainer & Visualizer &copy;{" "}
          {new Date().getFullYear()}
        </p>
      </footer>
    </div>
  );
}
