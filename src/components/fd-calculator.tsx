"use client";

import { useState, useMemo } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Pie,
  PieChart,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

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
import { Loader2 } from "lucide-react";

const formSchema = z.object({
  principal: z.coerce.number().min(1, { message: "Amount must be at least 1." }),
  rate: z.coerce.number().min(0.1, { message: "Interest rate must be positive." }).max(100, { message: "Rate seems too high." }),
  term: z.coerce.number().int().min(1, { message: "Term must be at least 1 month." }),
  compoundingFrequency: z.enum(["1", "2", "4", "12"]),
});

type FormValues = z.infer<typeof formSchema>;

interface CalculationResult {
  maturityAmount: number;
  interestEarned: number;
}

const COLORS = ["#0088FE", "#00C49F"];
const RADIAN = Math.PI / 180;
const renderCustomizedLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, percent, index }: any) => {
  const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
  const x = cx + radius * Math.cos(-midAngle * RADIAN);
  const y = cy + radius * Math.sin(-midAngle * RADIAN);

  return (
    <text x={x} y={y} fill="white" textAnchor={x > cx ? 'start' : 'end'} dominantBaseline="central">
      {`${(percent * 100).toFixed(0)}%`}
    </text>
  );
};


export default function FdCalculator() {
  const [result, setResult] = useState<CalculationResult | null>(null);
  const [isCalculating, setIsCalculating] = useState(false);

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

    // Simulate calculation delay
    setTimeout(() => {
      const p = values.principal;
      const r = values.rate / 100;
      const t = values.term / 12; // Convert months to years
      const n = parseInt(values.compoundingFrequency, 10);

      const maturityAmount = p * Math.pow(1 + r / n, n * t);
      const interestEarned = maturityAmount - p;

      setResult({
        maturityAmount,
        interestEarned,
      });
      setIsCalculating(false);
    }, 500);
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);
  };
  
  const yearlyData = useMemo(() => {
    if (!result) return [];

    const data = [];
    const p = form.getValues("principal");
    const r = form.getValues("rate") / 100;
    const n = parseInt(form.getValues("compoundingFrequency"), 10);
    const totalYears = Math.floor(form.getValues("term") / 12);

    let previousBalance = p;

    for (let year = 1; year <= totalYears; year++) {
      const t = year;
      const maturityForYear = p * Math.pow(1 + r / n, n * t);
      const interestForYear = maturityForYear - previousBalance;
      
      data.push({
        name: `Year #${year}`,
        closingBalance: parseFloat(maturityForYear.toFixed(2)),
        interestEarned: parseFloat(interestForYear.toFixed(2)),
      });

      previousBalance = maturityForYear;
    }

    // Handle remaining months if term is not a multiple of 12
    const remainingMonths = form.getValues("term") % 12;
    if (remainingMonths > 0) {
        const t = form.getValues("term") / 12;
        const finalMaturity = p * Math.pow(1 + r / n, n * t);
        const interestForFinalPeriod = finalMaturity - previousBalance;
        
        data.push({
            name: `Year #${totalYears + 1}`,
            closingBalance: parseFloat(finalMaturity.toFixed(2)),
            interestEarned: parseFloat(interestForFinalPeriod.toFixed(2)),
        });
    }
    
    return data;
}, [result, form]);


  const pieChartData = useMemo(() => {
    if (!result) return [];
    return [
      { name: "Amount", value: form.getValues("principal") },
      { name: "Interest Earned", value: result.interestEarned },
    ];
  }, [result, form]);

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
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
                <div>
                    <div className="flex flex-col rounded-lg border bg-card p-6 shadow-inner mb-4">
                      <p className="mb-2 text-sm text-muted-foreground">Maturity Amount</p>
                      <p className="font-headline text-3xl font-bold text-primary">{formatCurrency(result.maturityAmount)}</p>
                    </div>
                    <div className="flex flex-col rounded-lg border bg-card p-6 shadow-inner">
                      <p className="mb-2 text-sm text-muted-foreground">Total Interest Earned</p>
                      <p className="font-headline text-3xl font-bold text-primary">{formatCurrency(result.interestEarned)}</p>
                    </div>
                </div>
                <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={pieChartData}
                          cx="50%"
                          cy="50%"
                          labelLine={false}
                          label={renderCustomizedLabel}
                          outerRadius={80}
                          fill="#8884d8"
                          dataKey="value"
                        >
                          {pieChartData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(value: number) => formatCurrency(value)} />
                        <Legend />
                      </PieChart>
                    </ResponsiveContainer>
                </div>
              </div>
               {yearlyData.length > 0 && (
                <div className="mt-8">
                  <h3 className="text-xl font-semibold mb-4 text-center">FD Amount over the period</h3>
                  <div className="h-96">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={yearlyData}
                        margin={{
                          top: 5,
                          right: 30,
                          left: 20,
                          bottom: 5,
                        }}
                      >
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="name" />
                        <YAxis tickFormatter={(value) => formatCurrency(value)} />
                        <Tooltip formatter={(value: number, name: string) => [formatCurrency(value), name]}/>
                        <Legend />
                        <Bar dataKey="closingBalance" name="Closing Balance" fill="hsl(var(--primary))" />
                        <Bar dataKey="interestEarned" name="Interest Earned" fill="hsl(var(--accent))" />
                      </BarChart>
                    </ResponsiveContainer>
                     <p className="text-center text-sm text-muted-foreground mt-2">
                        Closing Balance is displayed left and the Interest Earned on right, for each year.
                     </p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
