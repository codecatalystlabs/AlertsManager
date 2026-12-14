import { useEffect } from "react";
import { useForm } from "react-hook-form";
import {
  Button,
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  Input,
  Switch,
  Textarea,
} from "moh-alerts-ui";

type LookupValues = { label: string; sortOrder: string; active: boolean };

export const AddDropdownOption = () => {
  const form = useForm<LookupValues>({
    defaultValues: { label: "Community health worker (VHT)", sortOrder: "3", active: true },
  });
  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(() => {})} className="grid gap-4">
        <FormField
          control={form.control}
          name="label"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Source of alert</FormLabel>
              <FormControl>
                <Input {...field} />
              </FormControl>
              <FormDescription>Shown in the Source of Alert dropdown on every intake form.</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="sortOrder"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Order</FormLabel>
              <FormControl>
                <Input type="number" inputMode="numeric" className="sm:max-w-40" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="active"
          render={({ field }) => (
            <FormItem className="flex items-center justify-between gap-4 space-y-0 rounded-lg border border-border p-3">
              <FormLabel>Show in pickers</FormLabel>
              <FormControl>
                <Switch checked={field.value} onCheckedChange={field.onChange} />
              </FormControl>
            </FormItem>
          )}
        />
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline">Cancel</Button>
          <Button type="submit">Save option</Button>
        </div>
      </form>
    </Form>
  );
};

type ForwardValues = { district: string; contactNumber: string; note: string };

export const ValidationErrors = () => {
  const form = useForm<ForwardValues>({
    defaultValues: { district: "Arua", contactNumber: "0772 12", note: "" },
  });
  useEffect(() => {
    form.setError("contactNumber", { type: "manual", message: "Enter a 10-digit number, e.g. 0772 123 456." });
    form.setError("note", { type: "manual", message: "Say why the district should look at this signal." });
  }, [form]);
  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(() => {})} className="grid gap-4">
        <FormField
          control={form.control}
          name="district"
          render={({ field }) => (
            <FormItem>
              <FormLabel>District</FormLabel>
              <FormControl>
                <Input {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="contactNumber"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Reporter phone number</FormLabel>
              <FormControl>
                <Input type="tel" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="note"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Note to the district</FormLabel>
              <FormControl>
                <Textarea rows={2} placeholder="e.g. Two suspected measles cases at Arua RRH" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </form>
    </Form>
  );
};
