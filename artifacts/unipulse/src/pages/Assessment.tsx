import { useState, useMemo } from "react";
import { useGetAssessmentQuestions, useSubmitAssessment, AssessmentSubmissionType, AssessmentResult } from "@workspace/api-client-react";
import { useLocation } from "wouter";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { getRiskLabel } from "@/lib/utils";
import { CheckCircle2, ChevronRight, ChevronLeft, ShieldCheck, ArrowRight } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function AssessmentWizard() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { data: questions, isLoading } = useGetAssessmentQuestions();
  const submitMutation = useSubmitAssessment();
  
  const [currentCategoryIndex, setCurrentCategoryIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [result, setResult] = useState<AssessmentResult | null>(null);

  const categories = useMemo(() => {
    if (!questions) return [];
    const cats = [...new Set(questions.map(q => q.category))];
    return cats;
  }, [questions]);

  const questionsForCurrentCategory = useMemo(() => {
    if (!questions || categories.length === 0) return [];
    return questions.filter(q => q.category === categories[currentCategoryIndex]);
  }, [questions, categories, currentCategoryIndex]);

  const canProceed = useMemo(() => {
    return questionsForCurrentCategory.every(q => answers[q.id] !== undefined);
  }, [questionsForCurrentCategory, answers]);

  const progress = categories.length > 0 
    ? ((currentCategoryIndex) / categories.length) * 100 
    : 0;

  const handleNext = () => {
    if (currentCategoryIndex < categories.length - 1) {
      setCurrentCategoryIndex(prev => prev + 1);
      window.scrollTo(0, 0);
    }
  };

  const handlePrev = () => {
    if (currentCategoryIndex > 0) {
      setCurrentCategoryIndex(prev => prev - 1);
      window.scrollTo(0, 0);
    }
  };

  const handleSubmit = () => {
    const formattedAnswers = Object.entries(answers).map(([questionId, value]) => ({
      questionId: Number(questionId),
      value
    }));

    submitMutation.mutate({
      data: {
        type: "weekly" as AssessmentSubmissionType,
        answers: formattedAnswers
      }
    }, {
      onSuccess: (data) => {
        setResult(data);
        window.scrollTo(0, 0);
        toast({
          title: "Assessment complete",
          description: "Your responses have been securely saved.",
        });
      },
      onError: () => {
        toast({
          title: "Error submitting assessment",
          description: "Please try again later.",
          variant: "destructive"
        });
      }
    });
  };

  if (isLoading) {
    return (
      <div className="max-w-2xl mx-auto space-y-6">
        <Skeleton className="h-8 w-1/3" />
        <Skeleton className="h-2 w-full" />
        <Card>
          <CardHeader><Skeleton className="h-6 w-1/4" /></CardHeader>
          <CardContent className="space-y-8">
            {[1, 2, 3].map(i => (
              <div key={i} className="space-y-4">
                <Skeleton className="h-4 w-3/4" />
                <div className="flex justify-between"><Skeleton className="h-10 w-full" /></div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    );
  }

  if (result) {
    return (
      <div className="max-w-3xl mx-auto space-y-6 animate-in fade-in zoom-in-95 duration-500">
        <div className="text-center mb-8">
          <div className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-risk-green/10 text-risk-green mb-4">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <h1 className="text-3xl font-bold text-foreground">Assessment Complete</h1>
          <p className="text-muted-foreground mt-2">Thank you for checking in. Here's your summary.</p>
        </div>

        <Card className="border-2 shadow-md">
          <CardContent className="p-8">
            <div className="flex flex-col md:flex-row items-center justify-between gap-8 border-b pb-8">
              <div className="text-center md:text-left">
                <p className="text-sm font-medium text-muted-foreground mb-1">Current Risk Level</p>
                <Badge variant={result.riskLevel} className="text-lg px-4 py-1">
                  {getRiskLabel(result.riskLevel)}
                </Badge>
              </div>
              <div className="text-center">
                <p className="text-sm font-medium text-muted-foreground mb-1">Wellness Score</p>
                <p className="text-5xl font-bold text-primary">{result.riskScore}<span className="text-xl font-normal text-muted-foreground">/100</span></p>
              </div>
            </div>

            <div className="pt-8">
              <h3 className="font-semibold text-lg mb-4">Breakdown</h3>
              <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                {Object.entries(result.breakdown).map(([cat, score]) => (
                  <div key={cat} className="bg-secondary/30 p-4 rounded-xl text-center">
                    <p className="text-xs uppercase tracking-wider text-muted-foreground mb-1">{cat}</p>
                    <p className="text-xl font-semibold">{score}</p>
                  </div>
                ))}
              </div>
            </div>

            {result.recommendations && result.recommendations.length > 0 && (
              <div className="pt-8 mt-8 border-t">
                <h3 className="font-semibold text-lg mb-4">Recommendations for You</h3>
                <ul className="space-y-3">
                  {result.recommendations.map((rec, i) => (
                    <li key={i} className="flex gap-3 text-sm">
                      <div className="h-5 w-5 shrink-0 rounded-full bg-primary/10 text-primary flex items-center justify-center font-semibold text-[10px] mt-0.5">
                        {i + 1}
                      </div>
                      <span className="leading-relaxed">{rec}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </CardContent>
          <CardFooter className="bg-muted/30 p-6 rounded-b-xl flex justify-between border-t">
            <Button variant="outline" onClick={() => setLocation("/dashboard")}>
              Back to Dashboard
            </Button>
            <Button onClick={() => setLocation("/appointments")}>
              Schedule Appointment <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </CardFooter>
        </Card>
      </div>
    );
  }

  const currentCategory = categories[currentCategoryIndex];

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="space-y-2">
        <h1 className="text-2xl font-bold">Wellness Check-in</h1>
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span className="capitalize">{currentCategory} (Step {currentCategoryIndex + 1} of {categories.length})</span>
          <span>{Math.round(progress)}% Complete</span>
        </div>
        <Progress value={progress} className="h-2" />
      </div>

      <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-secondary/50 text-secondary-foreground text-xs font-medium">
        <ShieldCheck className="h-3.5 w-3.5" />
        Your responses are confidential and secure.
      </div>

      <Card className="border shadow-sm animate-in fade-in slide-in-from-right-4 duration-300">
        <CardHeader className="bg-muted/20 border-b">
          <CardTitle className="capitalize text-xl">{currentCategory}</CardTitle>
          <CardDescription>Please answer based on the past week.</CardDescription>
        </CardHeader>
        <CardContent className="p-0 divide-y">
          {questionsForCurrentCategory.map((q, idx) => (
            <div key={q.id} className="p-6 md:p-8 space-y-4">
              <p className="text-base font-medium leading-relaxed">
                <span className="text-muted-foreground mr-2">{idx + 1}.</span> 
                {q.text}
              </p>
              <RadioGroup 
                value={answers[q.id]?.toString()} 
                onValueChange={(val) => setAnswers(prev => ({ ...prev, [q.id]: parseInt(val) }))}
                className="flex flex-col sm:flex-row gap-3 pt-2"
              >
                {q.responseOptions.map((opt) => (
                  <div key={opt.value} className="flex-1">
                    <Label
                      htmlFor={`q-${q.id}-opt-${opt.value}`}
                      className={`flex flex-col items-center justify-center p-4 rounded-xl border-2 cursor-pointer transition-all hover:bg-secondary/20 ${
                        answers[q.id] === opt.value 
                          ? 'border-primary bg-primary/5 text-primary' 
                          : 'border-border/50 bg-card text-muted-foreground'
                      }`}
                    >
                      <RadioGroupItem 
                        value={opt.value.toString()} 
                        id={`q-${q.id}-opt-${opt.value}`} 
                        className="sr-only" 
                      />
                      <span className="text-sm font-medium text-center">{opt.label}</span>
                    </Label>
                  </div>
                ))}
              </RadioGroup>
            </div>
          ))}
        </CardContent>
        <CardFooter className="p-6 bg-muted/10 border-t flex justify-between">
          <Button 
            variant="outline" 
            onClick={handlePrev} 
            disabled={currentCategoryIndex === 0 || submitMutation.isPending}
          >
            <ChevronLeft className="mr-2 h-4 w-4" /> Back
          </Button>
          
          {currentCategoryIndex === categories.length - 1 ? (
            <Button 
              onClick={handleSubmit} 
              disabled={!canProceed || submitMutation.isPending}
              className="bg-primary text-primary-foreground"
            >
              {submitMutation.isPending ? 'Submitting...' : 'Complete Assessment'} 
              {!submitMutation.isPending && <CheckCircle2 className="ml-2 h-4 w-4" />}
            </Button>
          ) : (
            <Button 
              onClick={handleNext} 
              disabled={!canProceed}
            >
              Next <ChevronRight className="ml-2 h-4 w-4" />
            </Button>
          )}
        </CardFooter>
      </Card>
    </div>
  );
}