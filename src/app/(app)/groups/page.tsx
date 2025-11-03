
"use client";

import React, { useState, useEffect } from 'react';
import Link from "next/link";
import { getLoans, type Loan } from "@/lib/data";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Eye, Users } from "lucide-react";
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/context/auth-context';
import { useRouter } from 'next/navigation';

type GroupInfo = {
    name: string;
    memberCount: number;
    activeLoans: number;
}

export default function GroupsPage() {
    const [groups, setGroups] = useState<GroupInfo[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const { user } = useAuth();
    const router = useRouter();

    useEffect(() => {
        if (user?.role === 'agent') {
            router.replace('/customers');
            return;
        }

        const fetchGroups = async () => {
            setIsLoading(true);
            const loans = await getLoans();
            const groupLoans = loans.filter(loan => loan.loanType === 'Group' && loan.groupName);

            const groupsMap = new Map<string, GroupInfo>();

            for (const loan of groupLoans) {
                if (groupsMap.has(loan.groupName!)) {
                    const group = groupsMap.get(loan.groupName!)!;
                    if (loan.status === 'Active' || loan.status === 'Overdue') {
                        group.activeLoans++;
                    }
                } else {
                    groupsMap.set(loan.groupName!, {
                        name: loan.groupName!,
                        memberCount: loan.groupSize || 0,
                        activeLoans: (loan.status === 'Active' || loan.status === 'Overdue') ? 1 : 0,
                    });
                }
            }

            setGroups(Array.from(groupsMap.values()));
            setIsLoading(false);
        };
        
        if (user?.role === 'admin') {
            fetchGroups();
        }
    }, [user, router]);

    if (isLoading || user?.role === 'agent') {
        return (
            <div className="space-y-8">
                 <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-3xl font-bold tracking-tight">Loan Groups</h1>
                        <p className="text-muted-foreground">Manage all your self-help groups (SHGs).</p>
                    </div>
                </div>
                 <Card>
                    <CardHeader>
                        <CardTitle>Group List</CardTitle>
                        <CardDescription>A list of all registered loan groups.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-4">
                            <Skeleton className="h-10 w-full" />
                            <Skeleton className="h-10 w-full" />
                            <Skeleton className="h-10 w-full" />
                        </div>
                    </CardContent>
                 </Card>
            </div>
        )
    }


    return (
        <div className="space-y-8">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Loan Groups</h1>
                    <p className="text-muted-foreground">Manage all your self-help groups (SHGs).</p>
                </div>
            </div>
            <Card>
                <CardHeader>
                    <CardTitle>Group List</CardTitle>
                    <CardDescription>A list of all registered loan groups.</CardDescription>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Group Name</TableHead>
                                <TableHead>Members</TableHead>
                                <TableHead>Active Loans</TableHead>
                                <TableHead className="text-right">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {groups.length > 0 ? groups.map((group) => (
                                <TableRow key={group.name}>
                                    <TableCell className="font-medium flex items-center gap-2">
                                        <Users className="h-4 w-4 text-muted-foreground" />
                                        {group.name}
                                    </TableCell>
                                    <TableCell>{group.memberCount}</TableCell>
                                    <TableCell>{group.activeLoans}</TableCell>
                                    <TableCell className="text-right">
                                        <Link href={`/customers/${group.name}`} passHref>
                                            <Button variant="outline" size="sm" className="gap-2">
                                                <Eye className="h-4 w-4" />
                                                View Profile
                                            </Button>
                                        </Link>
                                    </TableCell>
                                </TableRow>
                            )) : (
                                <TableRow>
                                    <TableCell colSpan={4} className="text-center h-24">No groups found.</TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </div>
    );
}
