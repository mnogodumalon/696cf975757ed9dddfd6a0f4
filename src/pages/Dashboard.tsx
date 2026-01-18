import { useEffect, useState } from 'react';
import { LivingAppsService, extractRecordId, createRecordUrl } from '@/services/livingAppsService';
import type { Quellen, Kategorien, Exzerpte } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  BookOpen,
  FileText,
  FolderOpen,
  PlusCircle,
  TrendingUp,
  AlertCircle,
  Loader2,
  Calendar,
} from 'lucide-react';
import { BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { format } from 'date-fns';
import { de } from 'date-fns/locale';

// Chart Colors
const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8', '#82CA9D', '#FFC658'];

export default function Dashboard() {
  // State
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [quellen, setQuellen] = useState<Quellen[]>([]);
  const [kategorien, setKategorien] = useState<Kategorien[]>([]);
  const [exzerpte, setExzerpte] = useState<Exzerpte[]>([]);

  // Dialog State
  const [dialogOpen, setDialogOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    quelle: '',
    kategorien: '',
    seitenzahl: '',
    zitat: '',
    notizen: '',
    zusammenfassung: '',
    exzerpt_datum: format(new Date(), 'yyyy-MM-dd'),
  });

  // Load Data
  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      setLoading(true);
      setError(null);

      const [quellenData, kategorienData, exzerpteData] = await Promise.all([
        LivingAppsService.getQuellen(),
        LivingAppsService.getKategorien(),
        LivingAppsService.getExzerpte(),
      ]);

      setQuellen(quellenData);
      setKategorien(kategorienData);
      setExzerpte(exzerpteData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Fehler beim Laden der Daten');
    } finally {
      setLoading(false);
    }
  }

  // Handle Form Submit
  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (!formData.quelle) {
      alert('Bitte wähle eine Quelle aus');
      return;
    }

    try {
      setSubmitting(true);

      // Prepare data for API
      const fields: Exzerpte['fields'] = {
        quelle: createRecordUrl(APP_IDS.QUELLEN, formData.quelle),
        seitenzahl: formData.seitenzahl || undefined,
        zitat: formData.zitat || undefined,
        notizen: formData.notizen || undefined,
        zusammenfassung: formData.zusammenfassung || undefined,
        exzerpt_datum: formData.exzerpt_datum,
      };

      // Add kategorie if selected
      if (formData.kategorien) {
        fields.kategorien = createRecordUrl(APP_IDS.KATEGORIEN, formData.kategorien);
      }

      await LivingAppsService.createExzerpteEntry(fields);

      // Reset form and close dialog
      setFormData({
        quelle: '',
        kategorien: '',
        seitenzahl: '',
        zitat: '',
        notizen: '',
        zusammenfassung: '',
        exzerpt_datum: format(new Date(), 'yyyy-MM-dd'),
      });
      setDialogOpen(false);

      // Reload data
      await loadData();
    } catch (err) {
      alert('Fehler beim Erstellen des Exzerpts: ' + (err instanceof Error ? err.message : 'Unbekannter Fehler'));
    } finally {
      setSubmitting(false);
    }
  }

  // Compute KPIs
  const exzerpteProQuelle = computeExzerpteProQuelle();
  const exzerpteProKategorie = computeExzerpteProKategorie();
  const publikationstypen = computePublikationstypen();
  const neuesteExzerpte = getNeuesteExzerpte();

  function computeExzerpteProQuelle() {
    const counts: { [quelleId: string]: number } = {};

    exzerpte.forEach((exzerpt) => {
      const quelleId = extractRecordId(exzerpt.fields.quelle);
      if (quelleId) {
        counts[quelleId] = (counts[quelleId] || 0) + 1;
      }
    });

    return Object.entries(counts)
      .map(([quelleId, count]) => {
        const quelle = quellen.find(q => q.record_id === quelleId);
        return {
          name: quelle?.fields.titel?.substring(0, 30) || 'Unbekannt',
          value: count,
        };
      })
      .sort((a, b) => b.value - a.value)
      .slice(0, 10); // Top 10
  }

  function computeExzerpteProKategorie() {
    const counts: { [kategorieId: string]: number } = {};

    exzerpte.forEach((exzerpt) => {
      const kategorieId = extractRecordId(exzerpt.fields.kategorien);
      if (kategorieId) {
        counts[kategorieId] = (counts[kategorieId] || 0) + 1;
      }
    });

    return Object.entries(counts)
      .map(([kategorieId, count]) => {
        const kategorie = kategorien.find(k => k.record_id === kategorieId);
        return {
          name: kategorie?.fields.kategoriename || 'Unkategorisiert',
          value: count,
        };
      })
      .sort((a, b) => b.value - a.value);
  }

  function computePublikationstypen() {
    const counts: { [typ: string]: number } = {};

    quellen.forEach((quelle) => {
      const typ = quelle.fields.publikationstyp || 'sonstiges';
      counts[typ] = (counts[typ] || 0) + 1;
    });

    const labels: { [key: string]: string } = {
      buch: 'Buch',
      zeitschriftenartikel: 'Zeitschriftenartikel',
      sammelband: 'Sammelband',
      webseite: 'Webseite',
      dissertation: 'Dissertation',
      konferenzbeitrag: 'Konferenzbeitrag',
      sonstiges: 'Sonstiges',
    };

    return Object.entries(counts).map(([typ, count]) => ({
      name: labels[typ] || typ,
      value: count,
    }));
  }

  function getNeuesteExzerpte() {
    return [...exzerpte]
      .sort((a, b) => new Date(b.createdat).getTime() - new Date(a.createdat).getTime())
      .slice(0, 5);
  }

  // Loading State
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground">Lade Dashboard...</p>
        </div>
      </div>
    );
  }

  // Error State
  if (error) {
    return (
      <div className="container mx-auto p-6 max-w-4xl">
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            <strong>Fehler beim Laden:</strong> {error}
          </AlertDescription>
        </Alert>
        <Button onClick={loadData} className="mt-4">
          Erneut versuchen
        </Button>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-4 md:p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Exzerpt-Manager</h1>
          <p className="text-muted-foreground">Verwalte deine wissenschaftlichen Exzerpte</p>
        </div>

        {/* Main Action Button */}
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button size="lg">
              <PlusCircle className="mr-2 h-5 w-5" />
              Neues Exzerpt
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Neues Exzerpt erstellen</DialogTitle>
              <DialogDescription>
                Erstelle ein neues Exzerpt aus einer Quelle
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Quelle (Required) */}
              <div className="space-y-2">
                <Label htmlFor="quelle">Quelle *</Label>
                <Select
                  value={formData.quelle}
                  onValueChange={(value) => setFormData({ ...formData, quelle: value })}
                  required
                >
                  <SelectTrigger id="quelle">
                    <SelectValue placeholder="Quelle auswählen..." />
                  </SelectTrigger>
                  <SelectContent>
                    {quellen.map((quelle) => (
                      <SelectItem key={quelle.record_id} value={quelle.record_id}>
                        {quelle.fields.autor_nachname && `${quelle.fields.autor_nachname}, `}
                        {quelle.fields.autor_vorname && `${quelle.fields.autor_vorname}: `}
                        {quelle.fields.titel || 'Ohne Titel'}
                        {quelle.fields.erscheinungsjahr && ` (${quelle.fields.erscheinungsjahr})`}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Kategorie (Optional) */}
              <div className="space-y-2">
                <Label htmlFor="kategorien">Kategorie</Label>
                <Select
                  value={formData.kategorien}
                  onValueChange={(value) => setFormData({ ...formData, kategorien: value })}
                >
                  <SelectTrigger id="kategorien">
                    <SelectValue placeholder="Kategorie auswählen (optional)" />
                  </SelectTrigger>
                  <SelectContent>
                    {kategorien.map((kat) => (
                      <SelectItem key={kat.record_id} value={kat.record_id}>
                        {kat.fields.kategoriename || 'Ohne Namen'}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Seitenzahl */}
              <div className="space-y-2">
                <Label htmlFor="seitenzahl">Seitenzahl</Label>
                <Input
                  id="seitenzahl"
                  value={formData.seitenzahl}
                  onChange={(e) => setFormData({ ...formData, seitenzahl: e.target.value })}
                  placeholder="z.B. 42-45 oder S. 123"
                />
              </div>

              {/* Datum */}
              <div className="space-y-2">
                <Label htmlFor="exzerpt_datum">Datum</Label>
                <Input
                  id="exzerpt_datum"
                  type="date"
                  value={formData.exzerpt_datum}
                  onChange={(e) => setFormData({ ...formData, exzerpt_datum: e.target.value })}
                  required
                />
              </div>

              {/* Zitat */}
              <div className="space-y-2">
                <Label htmlFor="zitat">Zitat / Textauszug</Label>
                <Textarea
                  id="zitat"
                  value={formData.zitat}
                  onChange={(e) => setFormData({ ...formData, zitat: e.target.value })}
                  placeholder="Direktes Zitat aus der Quelle..."
                  rows={4}
                />
              </div>

              {/* Notizen */}
              <div className="space-y-2">
                <Label htmlFor="notizen">Eigene Notizen</Label>
                <Textarea
                  id="notizen"
                  value={formData.notizen}
                  onChange={(e) => setFormData({ ...formData, notizen: e.target.value })}
                  placeholder="Deine Gedanken und Anmerkungen..."
                  rows={3}
                />
              </div>

              {/* Zusammenfassung */}
              <div className="space-y-2">
                <Label htmlFor="zusammenfassung">Zusammenfassung</Label>
                <Textarea
                  id="zusammenfassung"
                  value={formData.zusammenfassung}
                  onChange={(e) => setFormData({ ...formData, zusammenfassung: e.target.value })}
                  placeholder="Kurze Zusammenfassung des Inhalts..."
                  rows={3}
                />
              </div>

              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                  Abbrechen
                </Button>
                <Button type="submit" disabled={submitting}>
                  {submitting ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Erstelle...
                    </>
                  ) : (
                    'Exzerpt erstellen'
                  )}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Quellen</CardTitle>
            <BookOpen className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{quellen.length}</div>
            <p className="text-xs text-muted-foreground">
              Registrierte Quellen
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Exzerpte</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{exzerpte.length}</div>
            <p className="text-xs text-muted-foreground">
              Erstellte Exzerpte
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Kategorien</CardTitle>
            <FolderOpen className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{kategorien.length}</div>
            <p className="text-xs text-muted-foreground">
              Aktive Kategorien
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Aktivität</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {exzerpte.length > 0 ? Math.round(exzerpte.length / quellen.length * 10) / 10 : 0}
            </div>
            <p className="text-xs text-muted-foreground">
              Exzerpte pro Quelle
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Charts Row */}
      <div className="grid gap-4 md:grid-cols-2">
        {/* Exzerpte pro Quelle */}
        <Card>
          <CardHeader>
            <CardTitle>Exzerpte pro Quelle</CardTitle>
            <CardDescription>Top 10 meistexzerpierte Quellen</CardDescription>
          </CardHeader>
          <CardContent>
            {exzerpteProQuelle.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={exzerpteProQuelle}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" angle={-45} textAnchor="end" height={100} />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="value" fill="#0088FE" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-[300px] text-muted-foreground">
                Noch keine Exzerpte vorhanden
              </div>
            )}
          </CardContent>
        </Card>

        {/* Publikationstypen */}
        <Card>
          <CardHeader>
            <CardTitle>Publikationstypen</CardTitle>
            <CardDescription>Verteilung der Quellentypen</CardDescription>
          </CardHeader>
          <CardContent>
            {publikationstypen.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={publikationstypen}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {publikationstypen.map((_entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-[300px] text-muted-foreground">
                Noch keine Quellen vorhanden
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Exzerpte pro Kategorie */}
      {exzerpteProKategorie.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Exzerpte pro Kategorie</CardTitle>
            <CardDescription>Verteilung nach Themenbereichen</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={exzerpteProKategorie} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis type="number" />
                <YAxis dataKey="name" type="category" width={150} />
                <Tooltip />
                <Legend />
                <Bar dataKey="value" fill="#00C49F" name="Anzahl Exzerpte" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* Neueste Exzerpte */}
      <Card>
        <CardHeader>
          <CardTitle>Neueste Exzerpte</CardTitle>
          <CardDescription>Die letzten 5 erstellten Exzerpte</CardDescription>
        </CardHeader>
        <CardContent>
          {neuesteExzerpte.length > 0 ? (
            <div className="space-y-4">
              {neuesteExzerpte.map((exzerpt) => {
                const quelleId = extractRecordId(exzerpt.fields.quelle);
                const quelle = quelleId ? quellen.find(q => q.record_id === quelleId) : null;
                const kategorieId = extractRecordId(exzerpt.fields.kategorien);
                const kategorie = kategorieId ? kategorien.find(k => k.record_id === kategorieId) : null;

                return (
                  <div
                    key={exzerpt.record_id}
                    className="flex flex-col sm:flex-row sm:items-start gap-3 p-4 border rounded-lg hover:bg-accent/50 transition-colors"
                  >
                    <div className="flex-1 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="font-semibold">
                          {quelle?.fields.titel || 'Unbekannte Quelle'}
                        </h4>
                        {exzerpt.fields.seitenzahl && (
                          <Badge variant="outline">S. {exzerpt.fields.seitenzahl}</Badge>
                        )}
                        {kategorie && (
                          <Badge variant="secondary">{kategorie.fields.kategoriename}</Badge>
                        )}
                      </div>

                      {quelle && (
                        <p className="text-sm text-muted-foreground">
                          {quelle.fields.autor_nachname && `${quelle.fields.autor_nachname}, `}
                          {quelle.fields.autor_vorname}
                          {quelle.fields.erscheinungsjahr && ` (${quelle.fields.erscheinungsjahr})`}
                        </p>
                      )}

                      {exzerpt.fields.zitat && (
                        <p className="text-sm line-clamp-2 italic">
                          "{exzerpt.fields.zitat}"
                        </p>
                      )}

                      {exzerpt.fields.zusammenfassung && (
                        <p className="text-sm line-clamp-2">
                          {exzerpt.fields.zusammenfassung}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Calendar className="h-4 w-4" />
                      {format(new Date(exzerpt.createdat), 'dd.MM.yyyy', { locale: de })}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              <FileText className="h-12 w-12 mx-auto mb-3 opacity-50" />
              <p>Noch keine Exzerpte vorhanden</p>
              <Button className="mt-4" onClick={() => setDialogOpen(true)}>
                <PlusCircle className="mr-2 h-4 w-4" />
                Erstes Exzerpt erstellen
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Empty States for missing data */}
      {quellen.length === 0 && (
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            <strong>Keine Quellen vorhanden:</strong> Bitte erstelle zuerst Quellen, bevor du Exzerpte anlegst.
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
}
