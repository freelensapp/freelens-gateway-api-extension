import { Renderer } from "@freelensapp/extensions";
import { observer } from "mobx-react";
import { ReferenceGrant } from "../../api/k8s/reference-grant-v1beta1";

const {
  Component: { DrawerItem, DrawerTitle, Table, TableCell, TableHead, TableRow },
  Util: { createReactKey },
} = Renderer;

export const ReferenceGrantDetails = observer((props: Renderer.Component.KubeObjectDetailsProps<ReferenceGrant>) => {
  const { object } = props;
  const from = object.spec?.from ?? [];
  const to = object.spec?.to ?? [];

  return (
    <>
      <DrawerItem name="Name">{object.getName()}</DrawerItem>
      <DrawerItem name="Namespace">{object.getNs() ?? "-"}</DrawerItem>

      <DrawerTitle>From</DrawerTitle>
      {from.length > 0 && (
        <Table selectable tableId="referenceGrantFrom" scrollable={false} sortSyncWithUrl={false}>
          <TableHead flat sticky={false}>
            <TableCell>Group</TableCell>
            <TableCell>Kind</TableCell>
            <TableCell>Namespace</TableCell>
          </TableHead>
          {from.map((entry) => {
            const key = createReactKey(entry);

            return (
              <TableRow key={key} nowrap>
                <TableCell>{entry.group || "-"}</TableCell>
                <TableCell>{entry.kind}</TableCell>
                <TableCell>{entry.namespace}</TableCell>
              </TableRow>
            );
          })}
        </Table>
      )}
      {from.length === 0 && <DrawerItem name="From">-</DrawerItem>}

      <DrawerTitle>To</DrawerTitle>
      {to.length > 0 && (
        <Table selectable tableId="referenceGrantTo" scrollable={false} sortSyncWithUrl={false}>
          <TableHead flat sticky={false}>
            <TableCell>Group</TableCell>
            <TableCell>Kind</TableCell>
            <TableCell>Name</TableCell>
          </TableHead>
          {to.map((entry) => {
            const key = createReactKey(entry);

            return (
              <TableRow key={key} nowrap>
                <TableCell>{entry.group || "-"}</TableCell>
                <TableCell>{entry.kind}</TableCell>
                <TableCell>{entry.name ?? "-"}</TableCell>
              </TableRow>
            );
          })}
        </Table>
      )}
      {to.length === 0 && <DrawerItem name="To">-</DrawerItem>}
    </>
  );
});
