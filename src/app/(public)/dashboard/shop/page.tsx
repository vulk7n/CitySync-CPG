import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { ShoppingCart } from "lucide-react";

export default function ShopPage() {
  return (
    <div className="flex flex-1 items-center justify-center">
      <Card className="w-full max-w-md text-center">
        <CardHeader>
            <div className="mx-auto bg-primary/10 p-3 rounded-full w-fit">
                <ShoppingCart className="w-10 h-10 text-primary" />
            </div>
        </CardHeader>
        <CardContent>
          <CardTitle className="text-2xl">CitySync Shop</CardTitle>
          <CardDescription className="mt-2">
            This page is under construction. Soon you'll be able to buy city-branded merchandise and support local initiatives.
          </CardDescription>
        </CardContent>
      </Card>
    </div>
  );
}
