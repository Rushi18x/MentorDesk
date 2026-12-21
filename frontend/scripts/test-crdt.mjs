import test from 'node:test';
import assert from 'node:assert/strict';
import * as Y from 'yjs';

test('simultaneous changes converge even when delivered out of order or duplicated',()=>{
 const mentor=new Y.Doc(),student=new Y.Doc();
 mentor.getText('monaco').insert(0,'int value = 0;');
 Y.applyUpdate(student,Y.encodeStateAsUpdate(mentor));
 const a=[],b=[];
 mentor.on('update',u=>a.push(u));student.on('update',u=>b.push(u));
 mentor.getText('monaco').insert(0,'// mentor\n');
 student.getText('monaco').insert(0,'// student\n');
 const au=a[0],bu=b[0];
 Y.applyUpdate(mentor,bu);Y.applyUpdate(student,au);Y.applyUpdate(student,au);
 assert.equal(mentor.getText('monaco').toString(),student.getText('monaco').toString());
 assert.match(mentor.getText('monaco').toString(),/mentor/);
 assert.match(mentor.getText('monaco').toString(),/student/);
 const restored=new Y.Doc();Y.applyUpdate(restored,Y.encodeStateAsUpdate(mentor));
 assert.equal(restored.getText('monaco').toString(),mentor.getText('monaco').toString());
});
