import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button.tsx";
import { Card, CardContent } from "@/components/ui/card.tsx";
import { PATHS } from "@/constants/paths.ts";
import { VendorGlobalFormContainer } from "../components/VendorGlobalFormDialog.tsx";

/** Full-page create/edit for vendor global quotes. */
export function VendorGlobalFormPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const parsedId = id ? Number(id) : undefined;
  const globalId = parsedId !== undefined && !Number.isNaN(parsedId) ? parsedId : undefined;
  const isEditing = Boolean(globalId);

  const goBack = () => navigate(`${PATHS.vendor}?tab=global`);

  return (
    <div className="flex w-full flex-col gap-4">
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="sm" onClick={goBack} className="gap-2">
          <ArrowLeft className="size-4" />
          <span>Back to Global Rates</span>
        </Button>
      </div>

      <Card className="shadow-sm">
        <CardContent className="pt-6">
          <VendorGlobalFormContainer
            key={isEditing ? `edit-global-${globalId}` : "new-global"}
            globalId={globalId}
            onClose={goBack}
          />
        </CardContent>
      </Card>
    </div>
  );
}
