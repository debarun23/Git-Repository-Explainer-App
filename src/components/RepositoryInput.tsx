import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";

interface RepositoryInputProps {
  onGenerateDiagram?: (repoUrl: string) => void;
}

const RepositoryInput = ({
  onGenerateDiagram = () => {},
}: RepositoryInputProps) => {
  const [repoUrl, setRepoUrl] = useState<string>("");
  const [isLoading, setIsLoading] = useState<boolean>(false);

  const exampleRepos = [
    { name: "FastAPI", url: "https://github.com/tiangolo/fastapi" },
    { name: "Streamlit", url: "https://github.com/streamlit/streamlit" },
    { name: "Flask", url: "https://github.com/pallets/flask" },
    { name: "api-analytics", url: "https://github.com/plausible/analytics" },
    { name: "Monkeytype", url: "https://github.com/monkeytypegame/monkeytype" },
  ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!repoUrl.trim()) return;

    setIsLoading(true);
    // In a real implementation, we would validate the URL format here
    onGenerateDiagram(repoUrl);
    // Simulating API call completion
    setTimeout(() => setIsLoading(false), 1000);
  };

  const handleExampleClick = (url: string) => {
    setRepoUrl(url);
    onGenerateDiagram(url);
  };

  return (
    <Card className="w-full bg-background border-2 border-purple-100 shadow-md">
      <CardContent className="p-6">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="flex flex-col space-y-2">
            <div className="flex flex-col md:flex-row gap-4">
              <Input
                type="text"
                placeholder="https://github.com/username/repo"
                value={repoUrl}
                onChange={(e) => setRepoUrl(e.target.value)}
                className="flex-grow text-base"
              />
              <Button
                type="submit"
                disabled={isLoading || !repoUrl.trim()}
                className="bg-purple-600 hover:bg-purple-700 text-white"
              >
                {isLoading ? "Generating..." : "Diagram"}
              </Button>
            </div>
          </div>
        </form>

        <div className="mt-6">
          <p className="text-sm text-gray-600 mb-3">
            Try these example repositories:
          </p>
          <div className="flex flex-wrap gap-2">
            {exampleRepos.map((repo) => (
              <Button
                key={repo.name}
                variant="outline"
                className="bg-purple-100 hover:bg-purple-200 border-purple-300 text-purple-800"
                onClick={() => handleExampleClick(repo.url)}
              >
                {repo.name}
              </Button>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default RepositoryInput;
