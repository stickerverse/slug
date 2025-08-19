"use client";

import * as React from "react";
import {
  Check,
  Copy,
  Link,
  Loader2,
  Upload,
  Sparkles,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { generateSlugAction } from "@/app/actions";

export function SlugGenerator() {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = React.useState("upload");
  const [maxWords, setMaxWords] = React.useState([5]);
  const [file, setFile] = React.useState<File | null>(null);
  const [imageUrl, setImageUrl] = React.useState("");
  const [generatedSlug, setGeneratedSlug] = React.useState("");
  const [isLoading, setIsLoading] = React.useState(false);
  const [isCopied, setIsCopied] = React.useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0];
    if (selectedFile) {
      setFile(selectedFile);
    }
  };

  const handleGenerateSlug = async () => {
    setIsLoading(true);
    setGeneratedSlug("");

    let imageSource = "";
    if (activeTab === "upload" && file) {
      try {
        imageSource = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result as string);
          reader.onerror = (error) => reject(error);
          reader.readAsDataURL(file);
        });
      } catch (error) {
        toast({
          variant: "destructive",
          title: "Error Reading File",
          description: "Could not read the selected image file. Please try again.",
        });
        setIsLoading(false);
        return;
      }
    } else if (activeTab === "url" && imageUrl) {
      imageSource = imageUrl;
    } else {
      toast({
        variant: "destructive",
        title: "Input Missing",
        description: "Please provide an image file or a URL.",
      });
      setIsLoading(false);
      return;
    }

    try {
      const result = await generateSlugAction({
        imageSource,
        maxWords: maxWords[0],
      });
      if (result.error) {
        toast({
          variant: "destructive",
          title: "Generation Failed",
          description: result.error,
        });
      } else {
        setGeneratedSlug(result.slug || "");
      }
    } catch (e) {
      toast({
        variant: "destructive",
        title: "An Error Occurred",
        description: "An unexpected error occurred. Please try again later.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopy = () => {
    if (!generatedSlug) return;
    navigator.clipboard.writeText(generatedSlug);
    setIsCopied(true);
    toast({ title: "Copied to clipboard!" });
    setTimeout(() => setIsCopied(false), 2000);
  };

  return (
    <Card className="w-full max-w-2xl shadow-lg">
      <CardHeader>
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary">
            <Sparkles className="h-6 w-6 text-primary-foreground" />
          </div>
          <div>
            <CardTitle className="font-headline text-3xl">Slugify</CardTitle>
            <CardDescription>
              Generate SEO-friendly slugs for your images using AI.
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        <Tabs defaultValue="upload" className="w-full" onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="upload">
              <Upload className="mr-2 h-4 w-4" />
              Image Upload
            </TabsTrigger>
            <TabsTrigger value="url">
              <Link className="mr-2 h-4 w-4" />
              Image URL
            </TabsTrigger>
          </TabsList>
          <TabsContent value="upload" className="mt-6">
            <label
              htmlFor="image-upload"
              className="relative block cursor-pointer rounded-lg border-2 border-dashed border-border p-8 text-center transition-colors hover:border-primary/50 hover:bg-accent/50"
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                  setFile(e.dataTransfer.files[0]);
                }
              }}
            >
              <Upload className="mx-auto mb-4 h-10 w-10 text-muted-foreground" />
              <p className="font-semibold text-foreground">
                Click to upload or drag and drop
              </p>
              <p className="text-sm text-muted-foreground">
                PNG, JPG, or WEBP
              </p>
              {file && (
                <p className="mt-4 rounded-md bg-primary/10 px-3 py-1 text-sm font-medium text-primary">
                  {file.name}
                </p>
              )}
            </label>
            <Input
              id="image-upload"
              ref={fileInputRef}
              type="file"
              className="hidden"
              onChange={handleFileChange}
              accept="image/png, image/jpeg, image/webp"
            />
          </TabsContent>
          <TabsContent value="url" className="mt-6">
            <div className="space-y-2">
              <Label htmlFor="image-url">Image URL</Label>
              <Input
                id="image-url"
                type="url"
                placeholder="https://example.com/image.jpg"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
              />
            </div>
          </TabsContent>
        </Tabs>

        <div className="space-y-3">
          <Label htmlFor="max-words">
            Max Words: <span className="font-bold text-primary">{maxWords[0]}</span>
          </Label>
          <Slider
            id="max-words"
            min={1}
            max={10}
            step={1}
            value={maxWords}
            onValueChange={setMaxWords}
          />
        </div>

        <Button
          onClick={handleGenerateSlug}
          disabled={isLoading}
          className="w-full"
          size="lg"
        >
          {isLoading ? (
            <>
              <Loader2 className="mr-2 h-5 w-5 animate-spin" />
              Generating...
            </>
          ) : (
            <>
              <Sparkles className="mr-2 h-5 w-5" />
              Generate Slug
            </>
          )}
        </Button>
      </CardContent>
      {(isLoading || generatedSlug) && (
        <CardFooter>
          <div className="w-full space-y-2 pt-4">
            {isLoading && !generatedSlug && (
              <div className="flex items-center justify-center space-x-2 text-muted-foreground">
                <Loader2 className="h-5 w-5 animate-spin" />
                <span>Analyzing image and generating slug...</span>
              </div>
            )}
            {generatedSlug && (
              <div className="space-y-2">
                <Label htmlFor="slug-output">Generated Slug</Label>
                <div className="relative">
                  <Input
                    id="slug-output"
                    readOnly
                    value={generatedSlug}
                    className="font-code pr-12 text-base"
                  />
                  <Button
                    size="icon"
                    variant="ghost"
                    className="absolute right-1 top-1/2 h-8 w-8 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    onClick={handleCopy}
                  >
                    {isCopied ? (
                      <Check className="h-4 w-4" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                    <span className="sr-only">Copy slug</span>
                  </Button>
                </div>
              </div>
            )}
          </div>
        </CardFooter>
      )}
    </Card>
  );
}
