import CustomerKycForm from "@/components/forms/customer-kyc-form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function NewCustomerPage() {
    return (
        <div className="space-y-8">
            <div>
                <h1 className="text-3xl font-bold tracking-tight">New Customer</h1>
                <p className="text-muted-foreground">Fill out the form to add a new customer and complete their KYC.</p>
            </div>
            <Card className="max-w-2xl mx-auto">
                <CardHeader>
                    <CardTitle>Customer KYC Form</CardTitle>
                    <CardDescription>All fields are required unless marked optional.</CardDescription>
                </CardHeader>
                <CardContent>
                    <CustomerKycForm />
                </CardContent>
            </Card>
        </div>
    );
}
