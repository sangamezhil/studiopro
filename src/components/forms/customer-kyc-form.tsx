
"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import { useRouter } from "next/navigation";
import { addCustomer } from "@/lib/data";

const formSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters."),
  dob: z.string().refine((val) => !isNaN(Date.parse(val)), {
    message: "Invalid date format. Please use YYYY-MM-DD.",
  }).transform((val) => new Date(val)),
  mobile1: z.string().regex(/^\d{10}$/, "Must be a valid 10-digit number."),
  mobile2: z.string().regex(/^\d{10}$/, "Must be a valid 10-digit number.").optional().or(z.literal('')),
  idType: z.enum(["Aadhaar", "PAN", "Ration", "Voter", "Bank", "Gas"]),
  idNumber: z.string().min(5, "ID number is required."),
  address: z.string().min(10, "Address is required."),
});

export default function CustomerKycForm() {
  const { toast } = useToast();
  const router = useRouter();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      mobile1: "",
      mobile2: "",
      idType: "Aadhaar",
      idNumber: "",
      address: "",
    },
  });

  async function onSubmit(values: z.infer<typeof formSchema>) {
    addCustomer(values)
        .then(newCustomer => {
            toast({
                title: "Success!",
                description: `Customer ${newCustomer.name} (ID: ${newCustomer.id}) has been created.`,
            });
            router.push("/customers");
            router.refresh(); // Refresh the page to show the new customer
        })
        .catch(error => {
            toast({
                variant: "destructive",
                title: "Error",
                description: error.message || "Failed to create customer. Please try again.",
            });
        });
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Full Name</FormLabel>
              <FormControl>
                <Input placeholder="Enter customer's full name" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="dob"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Date of Birth</FormLabel>
              <FormControl>
                <Input type="text" placeholder="YYYY-MM-DD" {...field} value={
                  field.value instanceof Date 
                  ? format(field.value, 'yyyy-MM-dd') 
                  : field.value || ''
                } />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <FormField
            control={form.control}
            name="mobile1"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Primary Mobile</FormLabel>
                <FormControl>
                  <Input type="tel" placeholder="10-digit mobile number" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="mobile2"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Secondary Mobile (Optional)</FormLabel>
                <FormControl>
                  <Input type="tel" placeholder="10-digit mobile number" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <FormField
            control={form.control}
            name="idType"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Primary ID</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select ID type" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="Aadhaar">Aadhaar Card</SelectItem>
                    <SelectItem value="PAN">PAN Card</SelectItem>
                    <SelectItem value="Voter">Voter ID</SelectItem>
                    <SelectItem value="Ration">Ration Card</SelectItem>
                    <SelectItem value="Bank">Bank Passbook</SelectItem>
                    <SelectItem value="Gas">Gas Connection</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="idNumber"
            render={({ field }) => (
              <FormItem>
                <FormLabel>ID Number</FormLabel>
                <FormControl>
                  <Input placeholder="Enter ID number" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <FormField
          control={form.control}
          name="address"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Full Address</FormLabel>
              <FormControl>
                <Textarea placeholder="Enter customer's full address" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button type="submit" className="w-full">Create Customer</Button>
      </form>
    </Form>
  );
}

    