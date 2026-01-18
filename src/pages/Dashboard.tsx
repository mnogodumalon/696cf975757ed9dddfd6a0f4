import { useEffect, useState } from 'react';
import { LivingAppsService, extractRecordId, createRecordUrl } from '@/services/livingAppsService';
import type { Exzerpte, Kategorien, SchnelleQuellenerfassung } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  BookOpen,
  FileText,
  FolderTree,
  Library,
  PlusCircle,
  Calendar,
  TrendingUp,
  AlertCircle,
  Search
} from 'lucide-react';
import { format, formatDistance } from 'date-fns';
import { de } from 'date-fns/locale';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';

export default function Dashboard() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Data States
  const [exzerpte, setExzerpte] = useState<Exzerpte[]>([]);
  const [kategorien, setKategorien] = useState<Kategorien[]>([]);
  const [quellen, setQuellen] = useState<SchnelleQuellenerfassung[]>([]);

  // Dialog State
  const [dialogOpen, setDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    quelle: '',
    seitenzahl: '',
    zitat: '',
    notizen: '',
    zusammenfassung: '',
    kategorien: '',
    exzerpt_datum: format(new Date(), 'yyyy-MM-dd')
  });

  // Search State
  const [searchTerm, setSearchTerm] = useState('');

  // Load Data
  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      setLoading(true);
      setError(null);

      const [exzerpteData, kategorienData, quellenData] = await Promise.all([
        LivingAppsService.getExzerpte(),
        LivingAppsService.getKategorien(),
        LivingAppsService.getSchnelleQuellenerfassung()
      ]);

      setExzerpte(exzerpteData);
      setKategorien(kategorienData);
      setQuellen(quellenData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Fehler beim Laden der Daten');
      console.error('Load error:', err);
    } finally {
      setLoading(false);
    }
  }

  // Create New Exzerpt
  async function handleCreateExzerpt() {
    try {
      setSaving(true);

      const fields: Exzerpte['fields'] = {
        seitenzahl: formData.seitenzahl || undefined,
        zitat: formData.zitat || undefined,
        notizen: formData.notizen || undefined,
        zusammenfassung: formData.zusammenfassung || undefined,
        exzerpt_datum: formData.exzerpt_datum || undefined,
      };

      // Add quelle if selected
      if (formData.quelle) {
        fields.quelle = createRecordUrl(APP_IDS.SCHNELLE_QUELLENERFASSUNG, formData.quelle);
      }

      // Add kategorie if selected
      if (formData.kategorien) {
        fields.kategorien = createRecordUrl(APP_IDS.KATEGORIEN, formData.kategorien);
      }

      await LivingAppsService.createExzerpteEntry(fields);

      // Reset form and close dialog
      setFormData({
        quelle: '',
        seitenzahl: '',
        zitat: '',
        notizen: '',
        zusammenfassung: '',
        kategorien: '',
        exzerpt_datum: format(new Date(), 'yyyy-MM-dd')
      });
      setDialogOpen(false);

      // Reload data
      await loadData();
    } catch (err) {
      alert('Fehler beim Erstellen des Exzerpts: ' + (err instanceof Error ? err.message : 'Unbekannter Fehler'));
      console.error('Create error:', err);
    } finally {
      setSaving(false);
    }
  }

  // --- KPIs ---
  const totalExzerpte = exzerpte.length;
  const totalQuellen = quellen.length;
  const totalKategorien = kategorien.length;

  // Exzerpte this month
  const thisMonth = new Date();
  const exzerpteThisMonth = exzerpte.filter(e => {
    if (!e.fields.exzerpt_datum) return false;
    const exzerptDate = new Date(e.fields.exzerpt_datum);
    return exzerptDate.getMonth() === thisMonth.getMonth() &&
           exzerptDate.getFullYear() === thisMonth.getFullYear();
  }).length;

  // --- Charts Data ---

  // Exzerpte per Category
  const exzerpteByKategorie: Record<string, number> = {};
  kategorien.forEach(kat => {
    exzerpteByKategorie[kat.fields.kategoriename || 'Unbekannt'] = 0;
  });
  exzerpte.forEach(ex => {
    const katId = extractRecordId(ex.fields.kategorien);
    if (katId) {
      const kat = kategorien.find(k => k.record_id === katId);
      const katName = kat?.fields.kategoriename || 'Unbekannt';
      exzerpteByKategorie[katName] = (exzerpteByKategorie[katName] || 0) + 1;
    }
  });

  const pieChartData = Object.entries(exzerpteByKategorie)
    .filter(([_, count]) => count > 0)
    .map(([name, value]) => ({ name, value }));

  const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8', '#82CA9D', '#FFC658'];

  // Exzerpte Timeline (last 6 months)
  const timelineData: { monat: string; anzahl: number }[] = [];
  for (let i = 5; i >= 0; i--) {
    const date = new Date();
    date.setMonth(date.getMonth() - i);
    const monthKey = format(date, 'MMM yyyy', { locale: de });

    const count = exzerpte.filter(e => {
      if (!e.fields.exzerpt_datum) return false;
      const exDate = new Date(e.fields.exzerpt_datum);
      return exDate.getMonth() === date.getMonth() &&
             exDate.getFullYear() === date.getFullYear();
    }).length;

    timelineData.push({ monat: monthKey, anzahl: count });
  }

  // --- Recent Exzerpte ---
  const recentExzerpte = [...exzerpte]
    .sort((a, b) => {
      const dateA = a.fields.exzerpt_datum ? new Date(a.fields.exzerpt_datum).getTime() : 0;
      const dateB = b.fields.exzerpt_datum ? new Date(b.fields.exzerpt_datum).getTime() : 0;
      return dateB - dateA;
    })
    .slice(0, 5);

  // Filter exzerpte by search
  const filteredExzerpte = searchTerm
    ? exzerpte.filter(ex => {
        const search = searchTerm.toLowerCase();
        return ex.fields.zitat?.toLowerCase().includes(search) ||
               ex.fields.notizen?.toLowerCase().includes(search) ||
               ex.fields.zusammenfassung?.toLowerCase().includes(search);
      })
    : recentExzerpte;

  // --- Render ---

  if (loading) {
    return (
      <div className="container mx-auto p-6 space-y-6">
        <Skeleton className="h-12 w-64" />
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
        </div>
        <Skeleton className="h-96" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto p-6">
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            {error}
            <Button onClick={loadData} variant="outline" size="sm" className="ml-4">
              Erneut versuchen
            </Button>
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-4xl font-bold tracking-tight">Exzerpt-Manager</h1>
          <p className="text-muted-foreground mt-2">
            Verwalte deine wissenschaftlichen Notizen und Quellen
          </p>
        </div>

        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button size="lg" className="gap-2">
              <PlusCircle className="h-5 w-5" />
              Neues Exzerpt
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Neues Exzerpt erstellen</DialogTitle>
              <DialogDescription>
                Erfasse ein neues Exzerpt aus deinen Quellen
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="quelle">Quelle</Label>
                <Select value={formData.quelle} onValueChange={(val) => setFormData(prev => ({ ...prev, quelle: val }))}>
                  <SelectTrigger>
                    <SelectValue placeholder="Quelle auswählen (optional)" />
                  </SelectTrigger>
                  <SelectContent>
                    {quellen.map(q => (
                      <SelectItem key={q.record_id} value={q.record_id}>
                        {q.fields.quick_autor_nachname && q.fields.quick_titel
                          ? `${q.fields.quick_autor_nachname} - ${q.fields.quick_titel}`
                          : q.fields.quick_titel || q.fields.quelle_url || 'Unbenannte Quelle'}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="kategorien">Kategorie</Label>
                <Select value={formData.kategorien} onValueChange={(val) => setFormData(prev => ({ ...prev, kategorien: val }))}>
                  <SelectTrigger>
                    <SelectValue placeholder="Kategorie auswählen (optional)" />
                  </SelectTrigger>
                  <SelectContent>
                    {kategorien.map(k => (
                      <SelectItem key={k.record_id} value={k.record_id}>
                        {k.fields.kategoriename || 'Unbenannt'}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="seitenzahl">Seitenzahl</Label>
                <Input
                  id="seitenzahl"
                  placeholder="z.B. 42-45"
                  value={formData.seitenzahl}
                  onChange={(e) => setFormData(prev => ({ ...prev, seitenzahl: e.target.value }))}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="zitat">Zitat / Textauszug</Label>
                <Textarea
                  id="zitat"
                  placeholder="Originaltext aus der Quelle..."
                  rows={4}
                  value={formData.zitat}
                  onChange={(e) => setFormData(prev => ({ ...prev, zitat: e.target.value }))}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="notizen">Eigene Notizen</Label>
                <Textarea
                  id="notizen"
                  placeholder="Deine Gedanken und Anmerkungen..."
                  rows={3}
                  value={formData.notizen}
                  onChange={(e) => setFormData(prev => ({ ...prev, notizen: e.target.value }))}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="zusammenfassung">Zusammenfassung</Label>
                <Textarea
                  id="zusammenfassung"
                  placeholder="Kurze Zusammenfassung des Inhalts..."
                  rows={3}
                  value={formData.zusammenfassung}
                  onChange={(e) => setFormData(prev => ({ ...prev, zusammenfassung: e.target.value }))}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="exzerpt_datum">Datum</Label>
                <Input
                  id="exzerpt_datum"
                  type="date"
                  value={formData.exzerpt_datum}
                  onChange={(e) => setFormData(prev => ({ ...prev, exzerpt_datum: e.target.value }))}
                />
              </div>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setDialogOpen(false)} disabled={saving}>
                Abbrechen
              </Button>
              <Button onClick={handleCreateExzerpt} disabled={saving}>
                {saving ? 'Speichert...' : 'Exzerpt erstellen'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Gesamt Exzerpte</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalExzerpte}</div>
            <p className="text-xs text-muted-foreground mt-1">
              Erfasste Textauszüge
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Diesen Monat</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{exzerpteThisMonth}</div>
            <p className="text-xs text-muted-foreground mt-1">
              Neue Exzerpte in {format(new Date(), 'MMMM', { locale: de })}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Quellen</CardTitle>
            <Library className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalQuellen}</div>
            <p className="text-xs text-muted-foreground mt-1">
              Verfügbare Literatur
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Kategorien</CardTitle>
            <FolderTree className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalKategorien}</div>
            <p className="text-xs text-muted-foreground mt-1">
              Themengebiete
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Charts Row */}
      <div className="grid gap-4 md:grid-cols-2">
        {/* Timeline Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Exzerpte Timeline</CardTitle>
            <CardDescription>Entwicklung der letzten 6 Monate</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={timelineData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="monat" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="anzahl" fill="#0088FE" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Category Distribution */}
        <Card>
          <CardHeader>
            <CardTitle>Verteilung nach Kategorien</CardTitle>
            <CardDescription>Exzerpte pro Themengebiet</CardDescription>
          </CardHeader>
          <CardContent>
            {pieChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={pieChartData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {pieChartData.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-[300px] text-muted-foreground">
                Keine Daten verfügbar
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent Exzerpte */}
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle>Aktuelle Exzerpte</CardTitle>
              <CardDescription>
                {searchTerm ? `${filteredExzerpte.length} Suchergebnisse` : 'Die letzten 5 Einträge'}
              </CardDescription>
            </div>
            <div className="relative w-72">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Exzerpte durchsuchen..."
                className="pl-8"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {filteredExzerpte.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <BookOpen className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p className="text-lg font-medium">
                {searchTerm ? 'Keine Exzerpte gefunden' : 'Noch keine Exzerpte vorhanden'}
              </p>
              <p className="text-sm mt-1">
                {searchTerm ? 'Versuche andere Suchbegriffe' : 'Erstelle dein erstes Exzerpt um loszulegen'}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredExzerpte.map((exzerpt) => {
                const quelleId = extractRecordId(exzerpt.fields.quelle);
                const quelle = quelleId ? quellen.find(q => q.record_id === quelleId) : null;

                const kategorieId = extractRecordId(exzerpt.fields.kategorien);
                const kategorie = kategorieId ? kategorien.find(k => k.record_id === kategorieId) : null;

                return (
                  <div
                    key={exzerpt.record_id}
                    className="border rounded-lg p-4 hover:bg-accent/50 transition-colors"
                  >
                    <div className="flex justify-between items-start mb-2">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          {exzerpt.fields.exzerpt_datum && (
                            <Badge variant="outline" className="gap-1">
                              <Calendar className="h-3 w-3" />
                              {format(new Date(exzerpt.fields.exzerpt_datum), 'dd.MM.yyyy')}
                            </Badge>
                          )}
                          {kategorie && (
                            <Badge variant="secondary">
                              {kategorie.fields.kategoriename}
                            </Badge>
                          )}
                        </div>

                        {quelle && (
                          <p className="text-sm font-medium text-muted-foreground mb-2">
                            Quelle: {quelle.fields.quick_autor_nachname && quelle.fields.quick_titel
                              ? `${quelle.fields.quick_autor_nachname} - ${quelle.fields.quick_titel}`
                              : quelle.fields.quick_titel || 'Unbenannte Quelle'}
                            {exzerpt.fields.seitenzahl && `, S. ${exzerpt.fields.seitenzahl}`}
                          </p>
                        )}
                      </div>
                    </div>

                    {exzerpt.fields.zitat && (
                      <div className="mb-3">
                        <p className="text-sm font-medium mb-1">Zitat:</p>
                        <p className="text-sm italic border-l-2 border-primary pl-3 py-1">
                          "{exzerpt.fields.zitat.substring(0, 200)}{exzerpt.fields.zitat.length > 200 ? '...' : ''}"
                        </p>
                      </div>
                    )}

                    {exzerpt.fields.zusammenfassung && (
                      <div className="mb-3">
                        <p className="text-sm font-medium mb-1">Zusammenfassung:</p>
                        <p className="text-sm text-muted-foreground">
                          {exzerpt.fields.zusammenfassung.substring(0, 150)}{exzerpt.fields.zusammenfassung.length > 150 ? '...' : ''}
                        </p>
                      </div>
                    )}

                    {exzerpt.fields.notizen && (
                      <div>
                        <p className="text-sm font-medium mb-1">Notizen:</p>
                        <p className="text-sm text-muted-foreground">
                          {exzerpt.fields.notizen.substring(0, 150)}{exzerpt.fields.notizen.length > 150 ? '...' : ''}
                        </p>
                      </div>
                    )}

                    <div className="mt-3 pt-3 border-t text-xs text-muted-foreground">
                      Erstellt {formatDistance(new Date(exzerpt.createdat), new Date(), { addSuffix: true, locale: de })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
