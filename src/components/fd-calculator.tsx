"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, BarChart, CartesianGrid, XAxis, YAxis, Bar } from "recharts";

import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, Sparkles } from "lucide-react";

import { suggestInterestRates, type InterestRateSuggestionsOutput } from "@/ai/flows/interest-rate-suggestions";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "./ui/chart";

const formSchema = z.object({
  principal: z.coerce.number().min(1, { message: "Amount must be at least 1." }),
  rate: z.coerce.number().min(0.1, { message: "Interest rate must be positive." }).max(100, { message: "Rate seems too high." }),
  term: z.coerce.number().int().min(1, { message: "Term must be at least 1 month." }),
  compoundingFrequency: z.enum(["1", "2", "4", "12"]),
});

type FormValues = z.infer<typeof formSchema>;

interface YearlyData {
    year: string;
    closingBalance: number;
    interestEarned: number;
}
  
interface CalculationResult {
  maturityAmount: number;
  interestEarned: number;
  principal: number;
  term: number;
  yearlyData: YearlyData[];
}

export default function FdCalculator() {
  const [result, setResult] = useState<CalculationResult | null>(null);
  const [isCalculating, setIsCalculating] = useState(false);
  const [aiSuggestion, setAiSuggestion] = useState<InterestRateSuggestionsOutput | null>(null);
  const [isFetchingSuggestion, setIsFetchingSuggestion] = useState(false);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      principal: 100000,
      rate: 6.5,
      term: 12,
      compoundingFrequency: "4",
    },
  });

  const onSubmit = (values: FormValues) => {
    setIsCalculating(true);
    setResult(null);
    setAiSuggestion(null);

    setTimeout(() => {
      const p = values.principal;
      const r = values.rate / 100;
      const t = values.term / 12;
      const n = parseInt(values.compoundingFrequency, 10);

      const maturityAmount = p * Math.pow(1 + r / n, n * t);
      const interestEarned = maturityAmount - p;
      
      const yearlyData: YearlyData[] = [];
      const totalYears = Math.ceil(values.term / 12);
      let previousYearBalance = p;

      for (let year = 1; year <= totalYears; year++) {
        const termInYears = Math.min(year, t);
        const closingBalance = p * Math.pow(1 + r / n, n * termInYears);
        const yearlyInterest = closingBalance - previousYearBalance;
        
        yearlyData.push({
          year: `Year #${year}`,
          closingBalance: closingBalance,
          interestEarned: yearlyInterest,
        });
        previousYearBalance = closingBalance;
      }

      setResult({
        maturityAmount,
        interestEarned,
        principal: p,
        term: values.term,
        yearlyData,
      });
      setIsCalculating(false);
    }, 500);
  };

  const handleGetAiSuggestions = async () => {
    if (!result) return;
    setIsFetchingSuggestion(true);
    setAiSuggestion(null);
    try {
      const suggestion = await suggestInterestRates({ principal: result.principal, fdTerm: result.term });
      setAiSuggestion(suggestion);
    } catch (error) {
      console.error("Error fetching AI suggestions:", error);
    } finally {
      setIsFetchingSuggestion(false);
    }
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);
  };

  const pieChartData = result ? [
    { name: 'Amount', value: result.principal, fill: 'hsl(var(--chart-2))' },
    { name: 'Total Interest Earned', value: result.interestEarned, fill: 'hsl(var(--accent))' },
  ] : [];

  const chartConfig = {
    principal: {
      label: "Amount",
      color: "hsl(var(--chart-2))",
    },
    interest: {
      label: "Total Interest Earned",
      color: "hsl(var(--accent))",
    },
    closingBalance: {
      label: "Closing Balance",
      color: "hsl(var(--chart-1))",
    },
    interestEarned: {
      label: "Interest Earned",
      color: "hsl(var(--chart-2))",
    },
  };

  return (
    <div className="space-y-8">
      <Card className="shadow-lg">
        <CardHeader>
          <CardTitle className="font-headline text-2xl">Calculate Your FD Returns</CardTitle>
          <CardDescription>Enter your investment details below to see the potential growth.</CardDescription>
        </CardHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)}>
            <CardContent className="space-y-6">
              <FormField
                control={form.control}
                name="principal"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Amount (₹)</FormLabel>
                    <FormControl>
                      <Input type="number" placeholder="e.g., 100000" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                <FormField
                  control={form.control}
                  name="rate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Annual Interest Rate (%)</FormLabel>
                      <FormControl>
                        <Input type="number" step="0.01" placeholder="e.g., 6.5" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="term"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Term (in months)</FormLabel>
                      <FormControl>
                        <Input type="number" placeholder="e.g., 12" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <FormField
                control={form.control}
                name="compoundingFrequency"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Compounding Frequency</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select compounding frequency" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="12">Monthly</SelectItem>
                        <SelectItem value="4">Quarterly</SelectItem>
                        <SelectItem value="2">Half-Yearly</SelectItem>
                        <SelectItem value="1">Annually</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
            <CardFooter>
              <Button type="submit" className="w-full bg-accent text-accent-foreground hover:bg-accent/90 text-base font-bold" disabled={isCalculating}>
                {isCalculating ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Calculating...
                  </>
                ) : (
                  "Calculate"
                )}
              </Button>
            </CardFooter>
          </form>
        </Form>
      </Card>

      {result && (
        <div className="animate-in fade-in-0 duration-700">
          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle className="font-headline text-2xl">Calculation Results</CardTitle>
            </CardHeader>
            <CardContent className="space-y-8">
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                <div className="flex flex-col rounded-lg border bg-card p-6 shadow-inner">
                  <p className="mb-2 text-sm text-muted-foreground">Maturity Amount</p>
                  <p className="font-headline text-3xl font-bold text-primary">{formatCurrency(result.maturityAmount)}</p>
                </div>
                <div className="flex flex-col rounded-lg border bg-card p-6 shadow-inner">
                  <p className="mb-2 text-sm text-muted-foreground">Total Interest Earned</p>
                  <p className="font-headline text-3xl font-bold text-primary">{formatCurrency(result.interestEarned)}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
                <div className="text-center">
                   <h3 className="font-headline text-xl font-semibold mb-4">
                    Amount vs. Interest
                  </h3>
                   <ChartContainer config={chartConfig} className="mx-auto aspect-square h-[250px]">
                      <PieChart>
                        <ChartTooltip
                          cursor={false}
                          content={<ChartTooltipContent 
                            hideLabel 
                            formatter={(value, name) => (
                              <div className="flex flex-col">
                                <span className="font-bold">{name}</span>
                                <span>{formatCurrency(value as number)}</span>
                              </div>
                            )}
                          />}
                        />
                        <Pie
                          data={pieChartData}
                          dataKey="value"
                          nameKey="name"
                          innerRadius={60}
                          strokeWidth={5}
                        >
                           {pieChartData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.fill} />
                          ))}
                        </Pie>
                      </PieChart>
                    </ChartContainer>
                </div>
                <div className="text-center">
                    <h3 className="font-headline text-xl font-semibold mb-4">
                        FD Amount Over the Period
                    </h3>
                    <ChartContainer config={chartConfig} className="mx-auto aspect-video h-[250px]">
                        <BarChart data={result.yearlyData}>
                            <CartesianGrid vertical={false} />
                            <XAxis
                                dataKey="year"
                                tickLine={false}
                                tickMargin={10}
                                axisLine={false}
                                tickFormatter={(value) => value.substring(0, 8)}
                            />
                            <YAxis
                                tickFormatter={(value) => formatCurrency(value as number).replace(/₹|,/g, '').replace('.00', '')}
                                type="number"
                                allowDecimals={false}
                            />
                             <ChartTooltip
                                content={
                                <ChartTooltipContent
                                    formatter={(value, name, props) => {
                                        const { payload } = props;
                                        return (
                                        <div className="flex flex-col">
                                            <span className="font-bold">Total: {formatCurrency(payload.closingBalance)}</span>
                                            <div className="flex items-center">
                                                <div className="w-2 h-2 rounded-full mr-2" style={{backgroundColor: 'hsl(var(--chart-1))'}}/>
                                                <span>Opening: {formatCurrency(payload.closingBalance - payload.interestEarned)}</span>
                                            </div>
                                            <div className="flex items-center">
                                                <div className="w-2 h-2 rounded-full mr-2" style={{backgroundColor: 'hsl(var(--chart-2))'}}/>
                                                <span>Interest: {formatCurrency(payload.interestEarned)}</span>
                                            </div>
                                        </div>
                                    )}}
                                    labelFormatter={() => ''}
                                />
                                }
                            />
                            <Bar dataKey="closingBalance" fill="hsl(var(--chart-1))" radius={4} stackId="a" />
                            <Bar dataKey="interestEarned" fill="hsl(var(--chart-2))" radius={4} stackId="a" />
                        </BarChart>
                    </ChartContainer>
                     <p className="text-sm text-muted-foreground mt-2">
                        Yearly growth showing opening balance and interest earned.
                    </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {result && (
        <div className="animate-in fade-in-0 slide-in-from-bottom-5 duration-700 delay-200 fill-mode-both">
          <Card className="border-primary/20 bg-primary/5 shadow-lg">
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-accent/20">
                    <Sparkles className="h-6 w-6 text-accent" />
                </div>
                <CardTitle className="font-headline text-2xl">Find Better Rates</CardTitle>
              </div>
              <CardDescription>Use AI to discover potentially higher interest rates for your investment profile.</CardDescription>
            </CardHeader>
            <CardContent>
              {isFetchingSuggestion ? (
                <div className="flex h-24 items-center justify-center rounded-lg border border-dashed">
                  <Loader2 className="mr-3 h-6 w-6 animate-spin text-muted-foreground" />
                  <p className="text-muted-foreground">Scanning for the best rates...</p>
                </div>
              ) : aiSuggestion ? (
                <div className="rounded-lg border bg-card p-4 shadow-sm">
                  <p className="whitespace-pre-wrap font-mono text-sm leading-relaxed">{aiSuggestion.suggestions}</p>
                </div>
              ) : (
                <Button onClick={handleGetAiSuggestions} variant="outline" className="w-full border-primary/50 text-primary hover:bg-primary/10">
                  <Sparkles className="mr-2 h-4 w-4" />
                  Get AI Suggestions
                </Button>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
