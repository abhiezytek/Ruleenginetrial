import React, { useState, useEffect } from 'react';
import { Header } from '../components/layout/Header';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Card, CardContent } from '../components/ui/card';
import { Label } from '../components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue
} from '../components/ui/select';
import { Switch } from '../components/ui/switch';
import { PageLoader } from '../components/shared/LoadingSpinner';
import { getDynamicFields, createDynamicField, deleteDynamicField, updateDynamicField } from '../lib/api';
import { FIELD_TYPES } from '../lib/constants';
import { toast } from 'sonner';
import {
    Plus,
    Trash2,
    Edit,
    MoreVertical,
    Save
} from 'lucide-react';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from '../components/ui/dialog';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '../components/ui/dropdown-menu';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '../components/ui/alert-dialog';

const DynamicFields = () => {
    const [dynamicFields, setDynamicFields] = useState([]);
    const [loading, setLoading] = useState(true);
    const [dialogOpen, setDialogOpen] = useState(false);
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
    const [fieldToDelete, setFieldToDelete] = useState(null);
    const [saving, setSaving] = useState(false);

    const [formData, setFormData] = useState({
        label: '',
        options: '',
        type: 'text',
        is_required: false
    });

    const fetchDynamicFields = async () => {
        try {
            setLoading(true);
            const response = await getDynamicFields();
            setDynamicFields(response.data);
        } catch (error) {
            toast.error('Failed to load scorecards');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchDynamicFields();
    }, []);

    const openCreateDialog = () => {
        setFieldToDelete(null);
        setFormData({
            label: '',
            options: '',
            type: 'text',
            is_required: false
        });
        setDialogOpen(true);
    };

    const openEditDialog = (field) => {
        setFieldToDelete(field);

        let formattedOptions = "";

        if (field.type === 'select' && field.options) {
            try {
                formattedOptions = JSON.parse(field.options).join(", ");
            } catch (e) {
                formattedOptions = field.options;
            }
        }

        setFormData({
            label: field.label,
            options: formattedOptions,
            type: field.type,
            is_required: field.is_required
        });

        setDialogOpen(true);
    };

    const getNextValues = (data) => {
        if (!data?.length) {
            return {
                nextSlot: "Extrafield1",
                nextDisplayOrder: 1
            };
        }

        const maxDisplayOrder = Math.max(
            ...data.map(item => item.display_order || 0)
        );

        const maxSlotNumber = Math.max(
            ...data.map(item => {
                const match = item.slot?.match(/\d+$/);
                return match ? parseInt(match[0], 10) : 0;
            })
        );

        return {
            nextSlot: `Extrafield${maxSlotNumber + 1}`,
            nextDisplayOrder: maxDisplayOrder + 1
        };
    };

    const handleSave = async () => {
        if (!formData.label.trim()) {
            toast.error('Label is required');
            return;
        }

        if (formData.type === "select") {
            if (!formData.options.trim()) {
                toast.error('Options is required for Select type');
                return;
            }
        }

        try {
            setSaving(true);
            const { nextSlot, nextDisplayOrder } = getNextValues(dynamicFields);
            const formattedOptions =
                formData.type === "select"
                    ? JSON.stringify(
                        formData.options
                            ?.split(",")
                            .map(v => v.trim())
                            .filter(v => v.length > 0)
                    )
                    : "";

            if (fieldToDelete) {
                const payload = {
                    label: formData.label.trim(),
                    type: formData.type || "text",
                    options: formattedOptions,
                    is_required: formData.is_required ?? false,
                };
                await updateDynamicField(fieldToDelete.id, payload);
                toast.success('Dynamic Field Updated');
            }
            else {

                const payload = {
                    slot: nextSlot,
                    label: formData.label.trim(),
                    type: formData.type || "text",
                    options: formattedOptions,
                    is_required: formData.is_required ?? false,
                    display_order: nextDisplayOrder
                };
                await createDynamicField(payload);
                toast.success('Dynamic Field Added');
            }
            setDialogOpen(false);
            fetchDynamicFields();
        } catch (error) {
            toast.error('Failed to Save Dynamic Field');
        } finally {
            setSaving(false);
        }
    };

    const confirmDelete = (dynamicField) => {
        setFieldToDelete(dynamicField);
        setDeleteDialogOpen(true);
    };

    const handleDelete = async () => {
        if (!fieldToDelete) return;
        try {
            await deleteDynamicField(fieldToDelete.id);
            toast.success('Dynamic Field deleted');
            setFieldToDelete(null);
            fetchDynamicFields();
        } catch (error) {
            toast.error('Failed to delete Dynamic Field');
        }
        finally {
            setDeleteDialogOpen(false);
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen" data-testid="scorecards-page">
                <Header title="Dynamic Fields" subtitle="Manage Dynamic Fields" />
                <PageLoader />
            </div>
        );
    }

    return (
        <div className="min-h-screen" data-testid="scorecards-page">
            <Header title="Dynamic Fields" subtitle="Manage Dynamic Fields" />

            <div className="p-6 space-y-6">
                <div className="flex justify-end">
                    <Button onClick={openCreateDialog} data-testid="create-scorecard-btn">
                        <Plus className="w-4 h-4 mr-2" />
                        Add Dynamic Field
                    </Button>
                </div>
                <Card className="border-slate-200">
                    <CardContent className="p-0">
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm" data-testid="fields-table">
                                <thead>
                                    <tr className="border-b border-slate-200 bg-slate-50">
                                        <th className="text-left py-3 px-4 font-semibold text-slate-600">Label</th>
                                        <th className="text-left py-3 px-4 font-semibold text-slate-600">Type</th>
                                        <th className="text-left py-3 px-4 font-semibold text-slate-600">Required</th>
                                        <th className="text-left py-3 px-4 font-semibold text-slate-600">Options</th>
                                        <th className="text-right py-3 px-4 font-semibold text-slate-600">Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {dynamicFields.map((field) => (
                                        <tr
                                            key={field.id}
                                            className="border-b border-slate-100 hover:bg-slate-50 transition-colors"
                                            data-testid={`field-row-${field.id}`}
                                        >
                                            <td className="py-3 px-4">
                                                <div>
                                                    <p className="font-medium text-slate-900">{field.label}</p>
                                                </div>
                                            </td>
                                            <td className="py-3 px-4">
                                                <p className="font-medium text-slate-900 capitalize">{field.type}</p>
                                            </td>
                                            <td className="py-3 px-4">
                                                <p className="font-medium text-slate-900">{field.is_required ? 'Yes' : 'No'}</p>
                                            </td>
                                            <td className="py-3 px-4">
                                                <p className="font-medium text-slate-900">
                                                    {field.options
                                                        ? (() => {
                                                            try {
                                                                return JSON.parse(field.options).join(", ");
                                                            } catch {
                                                                return field.options;
                                                            }
                                                        })()
                                                        : ""}
                                                </p>
                                            </td>

                                            <td className="py-3 px-4 text-right">
                                                <DropdownMenu>
                                                    <DropdownMenuTrigger asChild>
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            data-testid={`field-menu-${field.id}`}
                                                        >
                                                            <MoreVertical className="w-4 h-4" />
                                                        </Button>
                                                    </DropdownMenuTrigger>
                                                    <DropdownMenuContent align="end">

                                                        <DropdownMenuItem onClick={() => openEditDialog(field)}>
                                                            <Edit className="w-4 h-4 mr-2" />
                                                            Edit
                                                        </DropdownMenuItem>
                                                        <DropdownMenuItem
                                                            className="text-red-600"
                                                            onClick={() => confirmDelete(field)}
                                                        >
                                                            <Trash2 className="w-4 h-4 mr-2" />
                                                            Delete
                                                        </DropdownMenuItem>
                                                    </DropdownMenuContent>
                                                </DropdownMenu>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </CardContent>
                </Card>

                {/* Create/Edit Dialog */}
                <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                    <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
                        <DialogHeader>
                            <DialogTitle>
                                {fieldToDelete ? 'Edit' : 'Add'} Dynamic Field
                            </DialogTitle>
                        </DialogHeader>

                        <div className="space-y-6 py-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div className="col-span-2">
                                    <Label>Label *</Label>
                                    <Input
                                        value={formData.label}
                                        onChange={(e) => setFormData({ ...formData, label: e.target.value })}
                                        placeholder="Field Label"
                                        className="mt-1.5"
                                        data-testid="scorecard-name-input"
                                    />
                                </div>
                                <div>
                                    <Label>Type</Label>
                                    <Select
                                        value={formData.type}
                                        onValueChange={(v) => setFormData({ ...formData, type: v })}
                                    >
                                        <SelectTrigger className="mt-1.5" data-testid="scorecard-product-select">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {FIELD_TYPES.map(p => (
                                                <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="flex items-center gap-2 pt-6">
                                    <Switch
                                        id="is_required"
                                        checked={formData.is_required}
                                        onCheckedChange={(checked) => setFormData({ ...formData, is_required: checked })}
                                    />
                                    <Label htmlFor="is_required">Required</Label>
                                </div>
                                {formData.type === 'select' && (
                                    <div className="col-span-2">
                                        <Label>Options</Label>
                                        <Input
                                            value={formData.options}
                                            disabled={formData.type !== 'select'}
                                            onChange={(e) => {
                                                setFormData({ ...formData, options: e.target.value })
                                            }}
                                            placeholder="Field Options (e.g. A, B, C)"
                                            className="mt-1.5"
                                        />
                                    </div>
                                )}
                            </div>
                        </div>

                        <DialogFooter>
                            <Button variant="outline" onClick={() => setDialogOpen(false)}>
                                Cancel
                            </Button>
                            <Button onClick={handleSave} disabled={saving} data-testid="save-scorecard-btn">
                                <Save className="w-4 h-4 mr-2" />
                                {saving ? 'Saving...' : 'Save Dynamic Field'}
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>

                {/* Delete Dialog */}
                <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                            <AlertDialogTitle>Delete Dynamic Field</AlertDialogTitle>
                            <AlertDialogDescription>
                                Are you sure you want to delete "{fieldToDelete?.label}"? This action cannot be undone.
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction onClick={handleDelete} className="bg-red-600 hover:bg-red-700">
                                Delete
                            </AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            </div>
        </div>
    );
};

export default DynamicFields;
