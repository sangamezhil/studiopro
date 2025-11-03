

"use client";

import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useSettings } from "@/context/settings-context";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import Image from "next/image";
import { useAuth } from '@/context/auth-context';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { useRouter } from 'next/navigation';
import { uploadInitialData, createUser, updateUser } from '@/lib/data';
import { useFirebase } from '@/firebase';
import { collection, onSnapshot } from 'firebase/firestore';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { UserPlus, Edit, Upload } from 'lucide-react';
import type { AppUser } from '@/context/auth-context';
import { Skeleton } from '@/components/ui/skeleton';

const DATA_UPLOADED_KEY = 'fintrack.dataUploaded';

export default function SettingsPage() {
    const { settings, setSettings } = useSettings();
    const { toast } = useToast();
    const { user } = useAuth();
    const router = useRouter();
    const fileInputRef = useRef<HTMLInputElement>(null);

    const [companyName, setCompanyName] = useState(settings.companyName);
    const [companyAddress, setCompanyAddress] = useState(settings.companyAddress);
    const [companyLogo, setCompanyLogo] = useState(settings.companyLogo);
    
    const [isDataUploaded, setIsDataUploaded] = useState(false);

    const { firestore } = useFirebase();
    const [users, setUsers] = useState<AppUser[]>([]);
    const [isAddUserDialogOpen, setIsAddUserDialogOpen] = useState(false);
    const [isEditUserDialogOpen, setIsEditUserDialogOpen] = useState(false);
    const [editingUser, setEditingUser] = useState<AppUser | null>(null);

    const [newUsername, setNewUsername] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [editUsername, setEditUsername] = useState('');


    useEffect(() => {
        if (user?.role === 'agent') {
            router.replace('/customers');
            return;
        }

        const dataUploaded = localStorage.getItem(DATA_UPLOADED_KEY) === 'true';
        setIsDataUploaded(dataUploaded);

        if (firestore && user?.role === 'admin') {
            const usersRef = collection(firestore, 'users');
            const unsubscribe = onSnapshot(usersRef, (snapshot) => {
                const userList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as AppUser));
                setUsers(userList);
            }, (error) => {
                console.error("Error fetching users:", error);
                toast({
                    variant: 'destructive',
                    title: 'Error fetching users',
                    description: "Could not fetch user list. You may not have permission."
                })
            });
            
            return () => unsubscribe();
        }
    }, [firestore, toast, user, router]);

    const handleUploadData = async () => {
        uploadInitialData()
            .then(() => {
                 localStorage.setItem(DATA_UPLOADED_KEY, 'true');
                setIsDataUploaded(true);
                toast({
                    title: "Data Uploaded",
                    description: "Initial mock data has been uploaded to Firestore.",
                });
            })
            .catch((error: any) => {
                toast({
                    variant: 'destructive',
                    title: 'Upload Failed',
                    description: error.message || "Could not upload initial data.",
                });
            });
    };


    const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setSettings({
            companyName,
            companyAddress,
            companyLogo,
        });
        toast({
            title: "Settings Saved",
            description: "Your company information has been updated.",
        });
        router.refresh();
    };

    const handleLogoChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                const newLogo = reader.result as string;
                setCompanyLogo(newLogo);
                toast({
                    title: "Logo Updated",
                    description: "Your company logo has been changed. Save changes to apply everywhere.",
                });
            };
            reader.readAsDataURL(file);
        }
    };

    const agentCount = useMemo(() => users.filter(u => u.role === 'agent').length, [users]);
    const isAddAgentDisabled = agentCount >= 2;

    const handleAddUser = async () => {
        if (isAddAgentDisabled) {
            toast({ variant: "destructive", title: "Limit Reached", description: "You cannot create more than 2 agents." });
            return;
        }
        if (!newUsername || !newPassword) {
            toast({ variant: "destructive", title: "Error", description: "Username and password are required." });
            return;
        }
        if (users.some(u => u.username === newUsername)) {
            toast({ variant: "destructive", title: "Error", description: "Username already exists." });
            return;
        }
        
        createUser(newUsername, newPassword, 'agent')
            .then(() => {
                toast({ title: "Success", description: `Agent '${newUsername}' has been created.` });
                setNewUsername('');
                setNewPassword('');
                setIsAddUserDialogOpen(false);
            })
            .catch((error: any) => {
                toast({ variant: "destructive", title: "Failed to create user", description: error.message });
            });
    };
    
    const openEditDialog = (userToEdit: AppUser) => {
        setEditingUser(userToEdit);
        setEditUsername(userToEdit.username);
        setIsEditUserDialogOpen(true);
    };

    const handleUpdateUser = async () => {
        if (!editingUser) return;

        if (editUsername && editUsername !== editingUser.username) {
            if (users.some(u => u.username === editUsername && u.id !== editingUser.id)) {
                toast({ variant: "destructive", title: "Error", description: "Username already exists." });
                return;
            }
            try {
                await updateUser(editingUser.id, { username: editUsername });
                toast({ title: "Success", description: `Username for '${editingUser.username}' has been updated.` });
                setIsEditUserDialogOpen(false);
                setEditingUser(null);
            } catch (error: any) {
                 toast({ variant: "destructive", title: "Failed to update username", description: error.message });
            }
        } else {
             setIsEditUserDialogOpen(false);
             setEditingUser(null);
        }
    };

    if (user?.role === 'agent') {
        return (
             <div className="space-y-8">
                 <div>
                    <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
                    <p className="text-muted-foreground">Manage your company profile and application settings.</p>
                </div>
                 <div className="grid gap-8 lg:grid-cols-2 xl:grid-cols-3">
                    <Skeleton className="h-96 w-full" />
                    <Skeleton className="h-96 w-full xl:col-span-2" />
                 </div>
            </div>
        );
    }

    return (
        <div className="space-y-8">
            <div className="flex items-center justify-between no-print">
                 <div>
                    <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
                    <p className="text-muted-foreground">Manage your company profile and application settings.</p>
                </div>
            </div>
            <div className="grid gap-8 lg:grid-cols-2 xl:grid-cols-3">
                <Card>
                    <CardHeader>
                        <CardTitle>Company Information</CardTitle>
                        <CardDescription>This information will be displayed across the application.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={handleSubmit} className="space-y-6">
                            <div className="space-y-2">
                                <Label htmlFor="companyName">Company Name</Label>
                                <Input id="companyName" name="companyName" value={companyName} onChange={(e) => setCompanyName(e.target.value)} />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="companyAddress">Company Address</Label>
                                <Textarea id="companyAddress" name="companyAddress" value={companyAddress} onChange={(e) => setCompanyAddress(e.target.value)} />
                            </div>
                            <div className="space-y-2">
                                <Label>Company Logo</Label>
                                <div className="flex items-center gap-4">
                                    <Image 
                                        src={companyLogo}
                                        alt="Company Logo" 
                                        width={120} 
                                        height={40} 
                                        className="rounded-md border bg-muted object-contain"
                                    />
                                    <Input 
                                      type="file" 
                                      ref={fileInputRef} 
                                      onChange={handleLogoChange} 
                                      className="hidden"
                                      accept="image/*"
                                    />
                                    <Button type="button" variant="outline" onClick={() => fileInputRef.current?.click()}>
                                      Change Logo
                                    </Button>
                                </div>
                            </div>
                            <Button type="submit">Save Changes</Button>
                        </form>
                    </CardContent>
                </Card>

                {user?.role === 'admin' && (
                    <Card className="xl:col-span-2">
                        <CardHeader className="flex flex-row items-center justify-between">
                            <div>
                                <CardTitle>User Management</CardTitle>
                                <CardDescription>View, create, and manage application users.</CardDescription>
                            </div>
                            <Dialog open={isAddUserDialogOpen} onOpenChange={setIsAddUserDialogOpen}>
                                <DialogTrigger asChild>
                                    <Button size="sm" className="gap-2" disabled={isAddAgentDisabled}>
                                      <UserPlus size={16}/>Add Agent
                                    </Button>
                                </DialogTrigger>
                                <DialogContent>
                                    <DialogHeader>
                                        <DialogTitle>Create New Agent</DialogTitle>
                                        <DialogDescription>
                                            Enter the username and password for the new agent. You can create up to 2 agents.
                                        </DialogDescription>
                                    </DialogHeader>
                                    <div className="grid gap-4 py-4">
                                        <div className="grid grid-cols-4 items-center gap-4">
                                            <Label htmlFor="new-username" className="text-right">Username</Label>
                                            <Input id="new-username" value={newUsername} onChange={(e) => setNewUsername(e.target.value)} className="col-span-3" />
                                        </div>
                                        <div className="grid grid-cols-4 items-center gap-4">
                                            <Label htmlFor="new-password" className="text-right">Password</Label>
                                            <Input id="new-password" type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="col-span-3" />
                                        </div>
                                    </div>
                                    <DialogFooter>
                                        <Button onClick={handleAddUser}>Create Agent</Button>
                                    </DialogFooter>
                                </DialogContent>
                            </Dialog>
                        </CardHeader>
                        <CardContent>
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Username</TableHead>
                                        <TableHead>Role</TableHead>
                                        <TableHead className="text-right">Actions</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {users.map((u) => (
                                        <TableRow key={u.id}>
                                            <TableCell className="font-medium">{u.username}</TableCell>
                                            <TableCell>
                                                <Badge variant={u.role === 'admin' ? 'default' : 'secondary'} className="capitalize">{u.role}</Badge>
                                            </TableCell>
                                            <TableCell className="text-right space-x-2">
                                                <Button variant="outline" size="sm" onClick={() => openEditDialog(u)} className="gap-2">
                                                    <Edit size={14}/>
                                                    Edit
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>
                )}
            </div>

            <Dialog open={isEditUserDialogOpen} onOpenChange={setIsEditUserDialogOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Edit User: {editingUser?.username}</DialogTitle>
                        <DialogDescription>
                           Change the username here. Password resets require a backend function for security and are disabled in this UI.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="edit-username" className="text-right">Username</Label>
                            <Input id="edit-username" value={editUsername} onChange={(e) => setEditUsername(e.target.value)} className="col-span-3" />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setIsEditUserDialogOpen(false)}>Cancel</Button>
                        <Button onClick={handleUpdateUser}>Save Changes</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

        </div>
    );
}
